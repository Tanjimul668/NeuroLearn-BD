import { query } from '../config/db.js';
import { getFreshQuizImage, sleep } from '../services/aiImageService.js';

const DELAY_MS = Number(process.env.AI_IMAGE_DELAY_MS || 1500);

const ALL_CATEGORY_CODES = [
  'fruits', 'animals', 'body-parts',
  'colors', 'shapes', 'counting',
  'addition', 'subtraction', 'bangla-vocab', 'gk-bd', 'science-basic', 'english-vocab'
];

const COUNT_OBJECTS = ['ducks', 'apples', 'balls', 'stars', 'flowers', 'chickens', 'cars', 'fish'];

function pickTwoObjects(seedNum) {
  const i = seedNum % COUNT_OBJECTS.length;
  const j = (i + 3) % COUNT_OBJECTS.length;
  return [COUNT_OBJECTS[i], COUNT_OBJECTS[j]];
}

function buildMathSubject(questionId, aStr, op, bStr) {
  const a = Number(aStr);
  const b = Number(bStr);
  const [objA, objB] = pickTwoObjects(questionId);
  if (op === '+') {
    return `${a} ${objA} grouped on the left side and ${b} ${objB} grouped on the right side`;
  }
  const remaining = Math.max(a - b, 0);
  return `${a} ${objA} in a row with ${b} taken away leaving ${remaining}`;
}

function buildCountingSubject(qText, correct) {
  if (!correct || !/^\d+$/.test(correct)) return null;

  const withDoes = qText.match(/how many ([a-z\s]+?) (?:does|do) (?:a |an )?([a-z\s]+?) have/i);
  const withOn = qText.match(/how many ([a-z\s]+?) are on ([a-z\s]+?)\??$/i);
  let countNoun = null;
  let subjPhrase = null;
  if (withDoes) {
    countNoun = withDoes[1].trim();
    subjPhrase = withDoes[2].trim();
  } else if (withOn) {
    countNoun = withOn[1].trim();
    subjPhrase = withOn[2].trim();
  }

  if (countNoun && subjPhrase) {
    let subjClean;
    if (/^you$/i.test(subjPhrase)) subjClean = "a child's face";
    else if (/^(one|two)\s/i.test(subjPhrase)) subjClean = subjPhrase;
    else subjClean = `a ${subjPhrase}`;
    return `${correct} ${countNoun} on ${subjClean}`;
  }

  return `${correct} ${countNoun || 'objects'}`;
}

function buildSubjectForQuestion(question, categoryCode) {
  const qText = question.question_text || '';
  const correct = question.correct_answer;

  switch (categoryCode) {
    case 'colors': {
      const objectMatch = qText.match(/What colou?r (?:is|are) (?:the |a |an )?([^?]+)\?/i);
      if (objectMatch && correct) {
        return `${correct.toLowerCase()} ${objectMatch[1].trim()}`;
      }
      if (correct) return `${correct.toLowerCase()} color`;
      return qText;
    }
    case 'shapes':
      return correct ? `${correct.toLowerCase()} shape` : qText;
    case 'fruits':
    case 'animals':
    case 'body-parts':
      return correct || qText;
    case 'counting': {
      const mathMatch = qText.match(/(\d+)\s*([+\-])\s*(\d+)/);
      if (mathMatch) return buildMathSubject(question.id, mathMatch[1], mathMatch[2], mathMatch[3]);
      return buildCountingSubject(qText, correct) || qText;
    }
    case 'addition':
    case 'subtraction': {
      const mathMatch = qText.match(/(\d+)\s*([+\-])\s*(\d+)/);
      return mathMatch ? buildMathSubject(question.id, mathMatch[1], mathMatch[2], mathMatch[3]) : qText;
    }
    case 'bangla-vocab': {
      const wordMatch = qText.match(/Bangla word for ([a-z\s]+)\??/i);
      return wordMatch ? wordMatch[1].trim() : (correct || qText);
    }
    case 'english-vocab': {
      const oppositeMatch = qText.match(/opposite of ([a-z]+)\??/i);
      if (oppositeMatch && correct) {
        return `${correct.toLowerCase()}`;
      }
      return correct || qText;
    }
    default:
      return correct || qText;
  }
}

async function generateForQuestion(question, categoryCode, ageGroup, force) {
  if (question.question_image && !force) return false;
  const subject = buildSubjectForQuestion(question, categoryCode);

  const url = await getFreshQuizImage({ subject, ageGroup, categoryCode });
  if (!url) return false;

  await query('UPDATE questions SET question_image = ? WHERE id = ?', [url, question.id]);
  return true;
}

async function generateForOption(option, categoryCode, ageGroup, force) {
  if (option.option_image && !force) return false;

  const url = await getFreshQuizImage({ subject: option.option_text, ageGroup, categoryCode });
  if (!url) return false;

  await query('UPDATE question_options SET option_image = ? WHERE id = ?', [url, option.id]);
  return true;
}

export async function generateImagesForCategory(categoryCode, { force = false, includeOptions = false } = {}) {
  const catRows = await query('SELECT id, name, age_group_code FROM categories WHERE code = ?', [categoryCode]);
  if (!catRows.length) {
    console.warn(`Category "${categoryCode}" not found — skipping (run schema.sql / seed:db first).`);
    return { generated: 0 };
  }
  const category = catRows[0];
  const questions = await query(
    `SELECT q.id, q.question_text, q.question_image,
            (SELECT qo.option_text FROM question_options qo
             WHERE qo.question_id = q.id AND qo.is_correct = 1
             LIMIT 1) AS correct_answer
     FROM questions q WHERE q.category_id = ?`,
    [category.id]
  );

  console.log(`\n"${category.name}" (age ${category.age_group_code}) — ${questions.length} question(s)`);
  let generated = 0;

  for (const q of questions) {
    try {
      const didGenerate = await generateForQuestion(q, categoryCode, category.age_group_code, force);
      if (didGenerate) {
        generated += 1;
        console.log(`  ✔ image for question #${q.id}: "${q.question_text}"`);
        await sleep(DELAY_MS);
      }
    } catch (err) {
      console.error(`  ✘ failed for question #${q.id}: ${err.message}`);
    }

    if (includeOptions) {
      const options = await query(
        'SELECT id, option_text, option_image FROM question_options WHERE question_id = ?',
        [q.id]
      );
      for (const opt of options) {
        try {
          const didGenerate = await generateForOption(opt, categoryCode, category.age_group_code, force);
          if (didGenerate) {
            generated += 1;
            console.log(`    ✔ image for option "${opt.option_text}"`);
            await sleep(DELAY_MS);
          }
        } catch (err) {
          console.error(`    ✘ failed for option "${opt.option_text}": ${err.message}`);
        }
      }
    }
  }

  console.log(`Done with "${categoryCode}" — ${generated} new image(s) generated.`);
  return { generated };
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const includeOptions = args.includes('--with-options');
  const onlyCode = args.find((a) => !a.startsWith('--'));

  const codes = onlyCode ? [onlyCode] : ALL_CATEGORY_CODES;

  console.log("Generating images for children's learning categories...");
  console.log(`Options: force=${force}, includeOptions=${includeOptions}`);

  for (const code of codes) {
    await generateImagesForCategory(code, { force, includeOptions });
  }

  console.log('\nAll done! Images are saved under public/ai-images and linked in the database.');
  process.exit(0);
}

if (process.argv[1] && process.argv[1].endsWith('seedImagesWithAI.js')) {
  main().catch((err) => {
    console.error('Image seeding failed:', err);
    process.exit(1);
  });
}