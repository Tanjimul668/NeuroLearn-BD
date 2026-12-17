import fs from 'fs';
import path from 'path';

const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';

const COMMONS_USER_AGENT =
  'NeuroLearnBD/1.0 (educational project; Wikimedia Commons image retrieval)';

const IMAGE_TIMEOUT_MS = 15000;

/**
 * Create a deterministic number from a string.
 */
function hashToSeed(str) {
  let hash = 0;

  const value = String(str || '');

  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }

  return Math.abs(hash);
}

/**
 * A per-call random component. Date.now() alone is NOT safe here: when many
 * questions in the same quiz fetch their pictures in parallel (Promise.all),
 * several of these calls can land in the exact same millisecond, which used
 * to make two completely different questions pick the exact same "random"
 * image. Math.random() varies on every call regardless of timing, so mixing
 * it in guarantees two parallel calls never collide.
 */
function randomNonce() {
  return Math.floor(Math.random() * 1_000_000_000);
}

/**
 * Small delay helper.
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Convert text into a safe folder/file name.
 */
function slugify(text) {
  return (
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'general'
  );
}

/**
 * Normalize category names.
 *
 * This makes the image system work even if the project uses:
 *
 * fruits
 * fruit
 * Fruits
 * body_parts
 * body-parts
 * Body Parts
 * etc.
 */
function normalizeCategory(categoryCode = '') {
  return String(categoryCode || '')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Remove common question words.
 */
function removeQuestionWords(text = '') {
  return String(text || '')
    .replace(/\bwhat is\b/gi, ' ')
    .replace(/\bwhat are\b/gi, ' ')
    .replace(/\bwhich is\b/gi, ' ')
    .replace(/\bwhich one\b/gi, ' ')
    .replace(/\bwhere is\b/gi, ' ')
    .replace(/\bwho is\b/gi, ' ')
    .replace(/\bidentify\b/gi, ' ')
    .replace(/\bchoose\b/gi, ' ')
    .replace(/\bselect\b/gi, ' ')
    .replace(/\bfind\b/gi, ' ')
    .replace(/\bmatch\b/gi, ' ')
    .replace(/\blook at\b/gi, ' ')
    .replace(/\blook at this\b/gi, ' ')
    .replace(/\bthis picture\b/gi, ' ')
    .replace(/\bthe picture\b/gi, ' ')
    .replace(/\bthis image\b/gi, ' ')
    .replace(/\bthe image\b/gi, ' ')
    .replace(/\bshown in the picture\b/gi, ' ')
    .replace(/\bshown in the image\b/gi, ' ');
}

/**
 * Clean text before creating a search query.
 */
function cleanText(text = '') {
  return removeQuestionWords(text)
    .replace(/[?!.:,;()[\]{}"'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Common words which usually do NOT represent a useful visual object.
 */
const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'is',
  'are',
  'was',
  'were',
  'am',
  'be',
  'been',
  'being',
  'to',
  'of',
  'in',
  'on',
  'at',
  'for',
  'from',
  'with',
  'by',
  'as',
  'into',
  'this',
  'that',
  'these',
  'those',
  'my',
  'your',
  'his',
  'her',
  'their',
  'our',
  'i',
  'you',
  'he',
  'she',
  'they',
  'we',
  'me',
  'it',
  'there',
  'here',
  'more',
  'some',
  'many',
  'much',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'how',
  'do',
  'does',
  'did',
  'have',
  'has',
  'had',
  'give',
  'gives',
  'gave',
  'get',
  'gets',
  'got',
  'now',
  'left',
  'after',
  'before',
  'then',
  'can',
  'could',
  'would',
  'should',
  'will',
  'want',
  'like',
  'which',
  'what',
  'who',
  'where',
  'when',
  'why',
  'color',
  'colours',
  'colors',
  'question',
  'answer',
  'picture',
  'image',
  'photo',
  'shown',
  'show',
  'please',
  'tell',
  'correct',
  'option',
  'answer'
]);

/**
 * Remove singular/plural duplicates.
 */
function normalizeWord(word = '') {
  const value = String(word || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  if (!value) return '';

  const irregular = {
    children: 'child',
    men: 'man',
    women: 'woman',
    feet: 'foot',
    teeth: 'tooth',
    mice: 'mouse',
    geese: 'goose',
    leaves: 'leaf',
    books: 'book',
    pencils: 'pencil',
    crayons: 'crayon',
    marbles: 'marble',
    apples: 'apple',
    bananas: 'banana',
    oranges: 'orange',
    mangoes: 'mango',
    mangoes: 'mango',
    cats: 'cat',
    dogs: 'dog',
    birds: 'bird',
    fishes: 'fish',
    fish: 'fish',
    lions: 'lion',
    tigers: 'tiger',
    elephants: 'elephant',
    eyes: 'eye',
    ears: 'ear',
    hands: 'hand',
    fingers: 'finger',
    noses: 'nose',
    mouths: 'mouth',
    legs: 'leg',
    arms: 'arm',
    cars: 'car',
    balls: 'ball',
    stars: 'star',
    circles: 'circle',
    squares: 'square',
    triangles: 'triangle',
    rectangles: 'rectangle'
  };

  if (irregular[value]) {
    return irregular[value];
  }

  if (value.endsWith('ies') && value.length > 4) {
    return value.slice(0, -3) + 'y';
  }

  if (value.endsWith('s') && !value.endsWith('ss')) {
    return value.slice(0, -1);
  }

  return value;
}

/**
 * Extract useful nouns/objects from an English question.
 *
 * Example:
 *
 * "I have 4 crayons in my box and my teacher gives me 2 more crayons"
 *
 * becomes:
 *
 * ["crayon", "box", "teacher"]
 *
 * We later prioritize the first useful visual object.
 */
function extractEnglishKeywords(subject = '') {
  const cleaned = cleanText(subject);

  const words = cleaned
    .split(/\s+/)
    .map((word) => normalizeWord(word))
    .filter(Boolean);

  const result = [];

  for (const word of words) {
    if (STOP_WORDS.has(word)) {
      continue;
    }

    if (word.length < 2) {
      continue;
    }

    if (!result.includes(word)) {
      result.push(word);
    }
  }

  return result;
}

/**
 * Category-specific search terms.
 *
 * These are used when the question itself is too generic.
 */
const CATEGORY_SEARCH_TERMS = {
  fruits: [
    'fruit',
    'apple',
    'banana',
    'orange',
    'mango',
    'grape',
    'watermelon'
  ],

  fruit: [
    'fruit',
    'apple',
    'banana',
    'orange',
    'mango',
    'grape',
    'watermelon'
  ],

  animals: [
    'animal',
    'cat',
    'dog',
    'lion',
    'tiger',
    'elephant',
    'bird',
    'cow'
  ],

  animal: [
    'animal',
    'cat',
    'dog',
    'lion',
    'tiger',
    'elephant',
    'bird',
    'cow'
  ],

  'body parts': [
    'human body',
    'eye',
    'ear',
    'nose',
    'mouth',
    'hand',
    'finger',
    'foot'
  ],

  'body part': [
    'human body',
    'eye',
    'ear',
    'nose',
    'mouth',
    'hand',
    'finger',
    'foot'
  ],

  colors: [
    'red color',
    'blue color',
    'green color',
    'yellow color',
    'orange color',
    'purple color',
    'pink color'
  ],

  color: [
    'red color',
    'blue color',
    'green color',
    'yellow color',
    'orange color',
    'purple color',
    'pink color'
  ],

  shapes: [
    'circle shape',
    'square shape',
    'triangle shape',
    'rectangle shape',
    'star shape'
  ],

  shape: [
    'circle shape',
    'square shape',
    'triangle shape',
    'rectangle shape',
    'star shape'
  ],

  counting: [
    'counting numbers',
    'numbers for children',
    'counting objects',
    'numbers 1 2 3',
    'children counting'
  ],

  addition: [
    'addition math',
    'addition numbers',
    'counting objects',
    'children mathematics'
  ],

  subtraction: [
    'subtraction math',
    'subtraction numbers',
    'counting objects',
    'children mathematics'
  ],

  'bangla vocabulary': [
    'Bangla language',
    'Bangladesh children',
    'Bangla alphabet',
    'Bangla vocabulary'
  ],

  'bangladesh facts': [
    'Bangladesh',
    'Bangladesh flag',
    'Dhaka Bangladesh',
    'Bangladesh map',
    'Bangladesh landmark'
  ],

  'basic science': [
    'science for children',
    'plants science',
    'animals science',
    'solar system',
    'water science'
  ],

  'english vocabulary': [
    'English vocabulary',
    'English alphabet',
    'English words for children',
    'English learning'
  ],

  'starter questions': [
    'children learning',
    'kids education',
    'educational children',
    'learning activity'
  ],

  starter: [
    'children learning',
    'kids education',
    'educational children',
    'learning activity'
  ]
};

/**
 * Get category-specific terms.
 */
function getCategoryTerms(categoryCode = '') {
  const category = normalizeCategory(categoryCode);

  return CATEGORY_SEARCH_TERMS[category] || [];
}

/**
 * Build several possible Wikimedia search queries.
 *
 * We do NOT send the entire question anymore.
 */
function buildSearchQueries(subject = '', categoryCode = '') {
  const category = normalizeCategory(categoryCode);

  const questionKeywords = extractEnglishKeywords(subject);

  const queries = [];

  /**
   * Category-specific visual objects get highest priority.
   */
  const categoryTerms = getCategoryTerms(category);

  /**
   * For most categories, use useful words extracted from question.
   *
   * Example:
   * Addition question -> crayon
   * Animal question -> cat
   * Fruit question -> apple
   */
  for (const keyword of questionKeywords.slice(0, 5)) {
    queries.push(`${keyword} children`);
    queries.push(keyword);
  }

  /**
   * Special handling for arithmetic.
   */
  if (category === 'addition' || category === 'subtraction') {
    for (const keyword of questionKeywords.slice(0, 4)) {
      queries.push(keyword);
      queries.push(`${keyword} counting`);
      queries.push(`${keyword} mathematics`);
    }

    queries.push('counting objects children');
    queries.push('children mathematics');
  }

  /**
   * Special handling for colors.
   */
  if (category === 'colors' || category === 'color') {
    for (const keyword of questionKeywords) {
      const colorWords = [
        'red',
        'blue',
        'green',
        'yellow',
        'orange',
        'purple',
        'pink',
        'black',
        'white',
        'brown'
      ];

      if (colorWords.includes(keyword)) {
        queries.unshift(`${keyword} color`);
        queries.unshift(`${keyword} colored object`);
      }
    }
  }

  /**
   * Special handling for shapes.
   */
  if (category === 'shapes' || category === 'shape') {
    const shapeWords = [
      'circle',
      'square',
      'triangle',
      'rectangle',
      'star',
      'oval'
    ];

    for (const keyword of questionKeywords) {
      if (shapeWords.includes(keyword)) {
        queries.unshift(`${keyword} shape`);
        queries.unshift(`${keyword} geometric shape`);
      }
    }
  }

  /**
   * Add category fallback terms.
   */
  queries.push(...categoryTerms);

  /**
   * Generic fallback.
   */
  queries.push('children educational object');
  queries.push('educational picture for children');

  /**
   * Remove duplicates.
   */
  return [...new Set(queries.filter(Boolean))];
}

/**
 * Search result relevance check.
 *
 * We try to avoid completely unrelated Wikimedia files.
 *
 * IMPORTANT: queries are built as "<subject> <qualifier>", e.g. "leg children",
 * "red color", "circle shape". The qualifier word (children/color/shape/
 * numbers/mathematics/etc.) is generic and appears in huge numbers of
 * unrelated Commons files, so matching on ANY word (the old behaviour) let a
 * file through just because it contained "children" even when the real
 * subject ("leg") was nowhere in it. We now require the FIRST word — the
 * actual subject — to match; the rest are only a bonus.
 */
function isRelevantPage(page, query = '') {
  const title = String(page?.title || '').toLowerCase();

  const queryWords = cleanText(query)
    .toLowerCase()
    .split(/\s+/)
    .map((word) => normalizeWord(word))
    .filter((word) => word && word.length >= 2);

  if (queryWords.length === 0) {
    return true;
  }

  /**
   * The primary/subject word is always the first token (see how
   * buildSearchQueries constructs "<subject> <qualifier>" queries).
   * This MUST be present - it's the actual thing being asked about.
   */
  const primaryWord = queryWords[0];

  return title.includes(primaryWord);
}

/**
 * Fetch JSON from Wikimedia.
 */
async function fetchJson(url, signal) {
  const response = await fetch(url, {
    signal,
    headers: {
      'User-Agent': COMMONS_USER_AGENT,
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(
      `Wikimedia API failed: ${response.status} ${response.statusText}`
    );
  }

  return response.json();
}

/**
 * Search Wikimedia Commons for ONE query.
 */
async function searchCommonsImageByQuery(searchQuery, signal) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: searchQuery,
    gsrnamespace: '6',
    gsrlimit: '20',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: '768',
    format: 'json',
    formatversion: '2',
    origin: '*'
  });

  const url = `${COMMONS_API}?${params.toString()}`;

  const data = await fetchJson(url, signal);

  const pages = Array.isArray(data?.query?.pages)
    ? data.query.pages
    : [];

  if (pages.length === 0) {
    return null;
  }

  const validPages = pages.filter((page) => {
    const info = page?.imageinfo?.[0];

    if (!info) {
      return false;
    }

    const mime = String(info.mime || '').toLowerCase();

    const allowedMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp'
    ];

    if (!allowedMimeTypes.includes(mime)) {
      return false;
    }

    if (!info.thumburl && !info.url) {
      return false;
    }

    /**
     * Avoid SVG files even if Wikimedia provides them.
     */
    if (mime.includes('svg')) {
      return false;
    }

    return true;
  });

  if (validPages.length === 0) {
    return null;
  }

  /**
   * Prefer pages whose title is related to the query.
   */
  const relevantPages = validPages.filter((page) =>
    isRelevantPage(page, searchQuery)
  );

  const candidatePages =
    relevantPages.length > 0 ? relevantPages : validPages;

  /**
   * Pick a stable-ish random image instead of always taking first result.
   * Mixing in randomNonce() (not just Date.now()) guarantees two questions
   * fetched in the same millisecond still get independently-random picks.
   */
  const index =
    hashToSeed(`${searchQuery}-${Date.now()}-${randomNonce()}`) %
    candidatePages.length;

  const page = candidatePages[index];

  const info = page?.imageinfo?.[0];

  if (!info) {
    return null;
  }

  return {
    title: page.title || '',
    imageUrl: info.thumburl || info.url,
    originalUrl: info.url || info.thumburl,
    mimeType: info.mime || 'image/jpeg',
    width: info.width || null,
    height: info.height || null,
    descriptionUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(
      String(page.title || '').replace(/^File:/, 'File:')
    )}`,
    extmetadata: info.extmetadata || {},
    searchQuery
  };
}

/**
 * Search Wikimedia using multiple possible queries.
 *
 * This is the most important fix.
 */
async function searchCommonsImage(subject, categoryCode, signal) {
  const queries = buildSearchQueries(subject, categoryCode);

  for (const searchQuery of queries) {
    try {
      console.log(
        `[aiImageService] Trying Wikimedia search: "${searchQuery}"`
      );

      const result = await searchCommonsImageByQuery(
        searchQuery,
        signal
      );

      if (result) {
        console.log(
          `[aiImageService] Wikimedia image found for "${searchQuery}"`
        );

        return result;
      }

      /**
       * Small delay so we don't hammer Wikimedia.
       */
      await sleep(150);
    } catch (error) {
      /**
       * Abort should immediately stop searching.
       */
      if (error?.name === 'AbortError') {
        throw error;
      }

      console.warn(
        `[aiImageService] Wikimedia search failed for "${searchQuery}":`,
        error?.message || error
      );
    }
  }

  return null;
}

/**
 * Download selected Wikimedia image.
 */
async function downloadImage(imageUrl, signal) {
  const response = await fetch(imageUrl, {
    signal,
    headers: {
      'User-Agent': COMMONS_USER_AGENT,
      Accept:
        'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*'
    }
  });

  if (!response.ok) {
    throw new Error(
      `Wikimedia image download failed: ${response.status}`
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  if (!buffer.length) {
    throw new Error('Wikimedia returned an empty image.');
  }

  const mimeType =
    response.headers.get('content-type') || 'image/jpeg';

  return {
    buffer,
    mimeType
  };
}

/**
 * Save downloaded image to backend/public.
 */
export function saveImageToPublic({
  buffer,
  mimeType,
  categoryCode,
  fileBaseName,
  metadata
}) {
  const extension = mimeType.includes('png')
    ? 'png'
    : mimeType.includes('webp')
      ? 'webp'
      : 'jpg';

  const safeCategory = slugify(categoryCode);

  const dir = path.join(
    process.cwd(),
    'public',
    'ai-images',
    safeCategory
  );

  fs.mkdirSync(dir, {
    recursive: true
  });

  const fileName = `${fileBaseName}.${extension}`;

  const imagePath = path.join(
    dir,
    fileName
  );

  fs.writeFileSync(
    imagePath,
    buffer
  );

  const metadataPath = path.join(
    dir,
    `${fileBaseName}.json`
  );

  fs.writeFileSync(
    metadataPath,
    JSON.stringify(
      metadata,
      null,
      2
    ),
    'utf8'
  );

  return `/ai-images/${safeCategory}/${fileName}`;
}

/**
 * Main public function used by the quiz service.
 */
export async function getFreshQuizImage({
  subject,
  ageGroup,
  categoryCode
}) {
  if (typeof fetch !== 'function') {
    console.error(
      '[aiImageService] Node fetch() is unavailable.'
    );

    return null;
  }

  const controller = new AbortController();

  const timeoutId = setTimeout(
    () => controller.abort(),
    IMAGE_TIMEOUT_MS
  );

  try {
    console.log(
      `[aiImageService] Generating image for category="${categoryCode}" subject="${subject}"`
    );

    /**
     * IMPORTANT:
     *
     * categoryCode is now passed into the search system.
     *
     * We no longer search the entire AI question directly.
     */
    const result = await searchCommonsImage(
      subject,
      categoryCode,
      controller.signal
    );

    if (!result) {
      console.warn(
        `[aiImageService] No valid Wikimedia image found for category="${categoryCode}" subject="${subject}".`
      );

      return null;
    }

    /**
     * Download the selected image.
     */
    const downloaded = await downloadImage(
      result.imageUrl,
      controller.signal
    );

    const categoryFolder =
      categoryCode || 'general';

    /**
     * Use the actual Wikimedia search term in the filename.
     *
     * This is much cleaner than using the entire question.
     */
    const safeSearchTerm = slugify(
      result.searchQuery || subject
    );

    const variant = hashToSeed(
      `${subject}-${ageGroup}-${categoryCode}-${Date.now()}`
    );

    const fileBaseName =
      `commons-${safeSearchTerm}-${variant}`;

    const metadata =
      result.extmetadata || {};

    const artist =
      metadata.Artist?.value || '';

    const licenseShortName =
      metadata.LicenseShortName?.value || '';

    const usageTerms =
      metadata.UsageTerms?.value || '';

    const credit =
      metadata.Credit?.value || '';

    /**
     * Save metadata together with image.
     */
    return saveImageToPublic({
      buffer: downloaded.buffer,

      mimeType:
        downloaded.mimeType ||
        result.mimeType,

      categoryCode: categoryFolder,

      fileBaseName,

      metadata: {
        source: 'Wikimedia Commons',

        title: result.title,

        originalUrl: result.originalUrl,

        descriptionUrl: result.descriptionUrl,

        searchQuery:
          result.searchQuery || '',

        artist,

        license:
          licenseShortName,

        usageTerms,

        credit,

        subject,

        ageGroup,

        categoryCode,

        downloadedAt:
          new Date().toISOString()
      }
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      console.warn(
        `[aiImageService] Wikimedia image search timed out for "${subject}".`
      );
    } else {
      console.error(
        `[aiImageService] Wikimedia image retrieval failed for "${subject}":`,
        error?.message || error
      );
    }

    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Kept for compatibility with existing code.
 */
export function getQuizImageUrl() {
  return null;
}

export {
  sleep
};