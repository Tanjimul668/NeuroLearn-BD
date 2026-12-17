const OLLAMA_URL =
  process.env.OLLAMA_URL ||
  'http://127.0.0.1:11434/api/generate';

const OLLAMA_MODEL =
  process.env.OLLAMA_MODEL ||
  'llama3.2';

async function callOllama(
  prompt,
  {
    timeoutMs = 90000,
    numPredict = 1400
  } = {}
) {
  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    timeoutMs
  );

  try {
    const response = await fetch(
      OLLAMA_URL,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          prompt,
          stream: false,
          format: 'json',
          options: {
            temperature: 0.7,
            num_predict: numPredict
          }
        })
      }
    );

    if (!response.ok) {
      const errText =
        await response.text().catch(() => '');

      throw new Error(
        `Ollama HTTP ${response.status}: ${errText}`
      );
    }

    const data =
      await response.json();

    return data.response || '';
  } finally {
    clearTimeout(timer);
  }
}

function parseJson(text) {
  const cleaned = String(text || '')
    .replace(/```json|```/g, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (e) {
    const arrayMatch =
      cleaned.match(/\[[\s\S]*\]/);

    if (arrayMatch) {
      try {
        return JSON.parse(
          arrayMatch[0]
        );
      } catch (_) {}
    }

    const objMatch =
      cleaned.match(/\{[\s\S]*\}/);

    if (objMatch) {
      try {
        return JSON.parse(
          objMatch[0]
        );
      } catch (_) {}
    }

    throw e;
  }
}

const fallbackFacts = [
  {
    fact: 'The national flower of Bangladesh is the water lily, called Shapla.',
    topic: 'Bangladesh',
    question: 'What is the national flower of Bangladesh?'
  },
  {
    fact: 'The Pacific Ocean is the largest ocean on Earth.',
    topic: 'World',
    question: 'Which is the largest ocean?'
  },
  {
    fact: 'The Sundarbans is famous for its mangrove forest and Royal Bengal tigers.',
    topic: 'Bangladesh',
    question: 'Which famous forest is in Bangladesh?'
  },
  {
    fact: 'A rainbow can show seven main colors.',
    topic: 'Science',
    question: 'How many main colors are commonly named in a rainbow?'
  },
  {
    fact: 'The Earth moves around the Sun.',
    topic: 'Science',
    question: 'What does the Earth move around?'
  }
];

export async function generateFunFact({
  childName = 'friend',
  age = 6
} = {}) {
  try {
    const raw =
      await callOllama(
        `You are Mimi, a friendly educational character for a Bangladeshi child named ${childName}, age ${age}. Generate ONE accurate, child-safe general knowledge fact about Bangladesh or the world. Use simple English, maximum 2 short sentences. Return JSON only: {"fact":"...","topic":"...","question":"..."}. Do not invent facts.`,
        {
          timeoutMs: 60000,
          numPredict: 300
        }
      );

    const result =
      parseJson(raw);

    if (result.fact) {
      return result;
    }

    console.error(
      '[AI Fact] Ollama JSON missing "fact" field.'
    );
  } catch (err) {
    console.error(
      '[AI Fact] Ollama call failed, using fallback fact. Reason:',
      err.message
    );
  }

  return fallbackFacts[
    Math.floor(
      Math.random() *
      fallbackFacts.length
    )
  ];
}

export async function generateStory({
  childName = 'friend',
  age = 6,
  milestone = 30
} = {}) {
  try {
    const raw =
      await callOllama(
        `Create a short, safe, educational story for a Bangladeshi child named ${childName}, age ${age}, who completed ${milestone} quizzes. Make it cheerful, simple English, 250-450 words, with a friendly animal and a small learning challenge. Return JSON only: {"title":"...","story":"...","lesson":"..."}. No violence, fear, medical advice, or scary content.`,
        {
          timeoutMs: 90000,
          numPredict: 900
        }
      );

    const result =
      parseJson(raw);

    if (
      result.title &&
      result.story
    ) {
      return result;
    }

    console.error(
      '[AI Story] Ollama JSON missing title/story.'
    );
  } catch (err) {
    console.error(
      '[AI Story] Ollama call failed, using fallback story. Reason:',
      err.message
    );
  }

  return {
    title: `${childName} and the Clever Little Bird`,
    story: `${childName} met a friendly little bird near a garden. The bird asked for help counting five colorful flowers. Together they counted each flower carefully. Then the bird asked a fun question about the sky. ${childName} answered and smiled. They learned that asking questions and practicing a little every day can make learning exciting. The bird thanked ${childName} and flew home, ready for another adventure.`,
    lesson:
      'Small practice and curious questions can make learning fun.'
  };
}

function normalizeOption(option) {
  if (
    typeof option === 'string' ||
    typeof option === 'number'
  ) {
    return String(option).trim();
  }

  if (
    option &&
    typeof option === 'object'
  ) {
    return String(
      option.text ??
      option.optionText ??
      option.option_text ??
      option.value ??
      option.label ??
      ''
    ).trim();
  }

  return '';
}

function normalizeQuizQuestion(raw) {
  const q =
    Array.isArray(raw)
      ? raw[0]
      : raw;

  if (
    !q ||
    typeof q !== 'object'
  ) {
    return null;
  }

  const prompt =
    String(
      q.prompt ??
      q.question ??
      q.questionText ??
      ''
    ).trim();

  const options =
    Array.isArray(q.options)
      ? q.options
          .map(normalizeOption)
          .filter(Boolean)
      : [];

  let correctAnswer =
    q.correctAnswer ??
    q.correct_answer ??
    q.answer ??
    '';

  if (
    typeof correctAnswer === 'number' &&
    Number.isInteger(correctAnswer) &&
    correctAnswer >= 0 &&
    correctAnswer < options.length
  ) {
    correctAnswer =
      options[correctAnswer];
  } else {
    correctAnswer =
      normalizeOption(
        correctAnswer
      );
  }

  const explanation =
    String(
      q.explanation ??
      q.reason ??
      ''
    ).trim();

  if (
    !prompt ||
    options.length !== 4 ||
    !correctAnswer
  ) {
    return null;
  }

  const uniqueOptions =
    new Set(
      options.map(
        (option) =>
          option.toLowerCase()
      )
    );

  if (
    uniqueOptions.size !== 4
  ) {
    return null;
  }

  const correctExists =
    options.some(
      (option) =>
        option.toLowerCase() ===
        correctAnswer.toLowerCase()
    );

  if (!correctExists) {
    return null;
  }

  return {
    prompt,
    options,
    correctAnswer:
      options.find(
        (option) =>
          option.toLowerCase() ===
          correctAnswer.toLowerCase()
      ),
    explanation:
      explanation ||
      'Keep practicing and learning a little every day.'
  };
}

function fallbackQuizQuestions(
  categoryName
) {
  const category =
    String(
      categoryName || ''
    ).toLowerCase();

  if (
    category.includes(
      'addition'
    )
  ) {
    return [
      {
        prompt: 'What is 2 + 2?',
        options: [
          '4',
          '2',
          '1',
          '5'
        ],
        correctAnswer: '4',
        explanation:
          'When we add 2 and 2, the total is 4.'
      },
      {
        prompt: 'What is 3 + 2?',
        options: [
          '5',
          '4',
          '6',
          '7'
        ],
        correctAnswer: '5',
        explanation:
          'Adding 3 and 2 gives us 5.'
      },
      {
        prompt: 'What is 5 + 1?',
        options: [
          '6',
          '5',
          '7',
          '4'
        ],
        correctAnswer: '6',
        explanation:
          'Adding 5 and 1 gives us 6.'
      },
      {
        prompt: 'What is 4 + 3?',
        options: [
          '7',
          '6',
          '8',
          '5'
        ],
        correctAnswer: '7',
        explanation:
          'Adding 4 and 3 gives us 7.'
      },
      {
        prompt: 'What is 6 + 2?',
        options: [
          '8',
          '7',
          '9',
          '6'
        ],
        correctAnswer: '8',
        explanation:
          'Adding 6 and 2 gives us 8.'
      }
    ];
  }

  if (
    category.includes('color') ||
    category.includes('colour')
  ) {
    return [
      {
        prompt:
          'What color is the sky on a sunny day?',
        options: [
          'Blue',
          'Red',
          'Green',
          'Yellow'
        ],
        correctAnswer: 'Blue',
        explanation:
          'On a clear sunny day, the sky usually looks blue.'
      },
      {
        prompt:
          'What color is a ripe banana?',
        options: [
          'Yellow',
          'Blue',
          'Purple',
          'Black'
        ],
        correctAnswer: 'Yellow',
        explanation:
          'A ripe banana is usually yellow.'
      },
      {
        prompt:
          'Which color is made by mixing red and yellow?',
        options: [
          'Orange',
          'Blue',
          'Green',
          'Purple'
        ],
        correctAnswer: 'Orange',
        explanation:
          'Red and yellow can make orange.'
      },
      {
        prompt:
          'Which color is like grass?',
        options: [
          'Green',
          'Pink',
          'Blue',
          'Purple'
        ],
        correctAnswer: 'Green',
        explanation:
          'Healthy grass is usually green.'
      },
      {
        prompt:
          'Which color is often used for the sun in drawings?',
        options: [
          'Yellow',
          'Blue',
          'Green',
          'Purple'
        ],
        correctAnswer: 'Yellow',
        explanation:
          'Children often draw the sun as yellow.'
      }
    ];
  }

  if (
    category.includes('fruit')
  ) {
    return [
      {
        prompt:
          'What color is the skin of a banana?',
        options: [
          'Yellow',
          'Red',
          'Green',
          'Blue'
        ],
        correctAnswer: 'Yellow',
        explanation:
          'A ripe banana usually has yellow skin.'
      },
      {
        prompt:
          'Which fruit is usually red or green?',
        options: [
          'Apple',
          'Banana',
          'Mango',
          'Coconut'
        ],
        correctAnswer: 'Apple',
        explanation:
          'Apples can commonly be red or green.'
      },
      {
        prompt:
          'Which fruit is often orange in color?',
        options: [
          'Orange',
          'Banana',
          'Blueberry',
          'Pear'
        ],
        correctAnswer: 'Orange',
        explanation:
          'An orange fruit is commonly orange in color.'
      },
      {
        prompt:
          'Which fruit has a large seed in the middle?',
        options: [
          'Mango',
          'Grape',
          'Banana',
          'Strawberry'
        ],
        correctAnswer: 'Mango',
        explanation:
          'A mango has one large seed inside.'
      },
      {
        prompt:
          'Which fruit is small and often purple or green?',
        options: [
          'Grape',
          'Banana',
          'Watermelon',
          'Coconut'
        ],
        correctAnswer: 'Grape',
        explanation:
          'Grapes can be green, red, or purple.'
      }
    ];
  }

  if (
    category.includes('animal')
  ) {
    return [
      {
        prompt:
          'Which animal says "meow"?',
        options: [
          'Cat',
          'Dog',
          'Cow',
          'Lion'
        ],
        correctAnswer: 'Cat',
        explanation:
          'A cat commonly makes a meowing sound.'
      },
      {
        prompt:
          'Which animal is known for having a trunk?',
        options: [
          'Elephant',
          'Rabbit',
          'Cat',
          'Fish'
        ],
        correctAnswer: 'Elephant',
        explanation:
          'An elephant has a long trunk.'
      },
      {
        prompt:
          'Which animal can fly?',
        options: [
          'Bird',
          'Cow',
          'Goat',
          'Dog'
        ],
        correctAnswer: 'Bird',
        explanation:
          'Many birds can fly.'
      },
      {
        prompt:
          'Which animal gives us milk?',
        options: [
          'Cow',
          'Lion',
          'Tiger',
          'Fish'
        ],
        correctAnswer: 'Cow',
        explanation:
          'Cows can provide milk.'
      },
      {
        prompt:
          'Which animal is often called the king of the jungle?',
        options: [
          'Lion',
          'Rabbit',
          'Fish',
          'Goat'
        ],
        correctAnswer: 'Lion',
        explanation:
          'The lion is commonly called the king of the jungle.'
      }
    ];
  }

  if (
    category.includes('shape')
  ) {
    return [
      {
        prompt:
          'Which shape has three sides?',
        options: [
          'Triangle',
          'Circle',
          'Square',
          'Rectangle'
        ],
        correctAnswer:
          'Triangle',
        explanation:
          'A triangle has three sides.'
      },
      {
        prompt:
          'Which shape is round?',
        options: [
          'Circle',
          'Square',
          'Triangle',
          'Rectangle'
        ],
        correctAnswer:
          'Circle',
        explanation:
          'A circle is round.'
      },
      {
        prompt:
          'Which shape has four equal sides?',
        options: [
          'Square',
          'Triangle',
          'Circle',
          'Oval'
        ],
        correctAnswer:
          'Square',
        explanation:
          'A square has four equal sides.'
      },
      {
        prompt:
          'Which shape has four sides but is longer than it is wide?',
        options: [
          'Rectangle',
          'Circle',
          'Triangle',
          'Oval'
        ],
        correctAnswer:
          'Rectangle',
        explanation:
          'A rectangle has four sides and is often longer than it is wide.'
      },
      {
        prompt:
          'Which shape has no corners?',
        options: [
          'Circle',
          'Square',
          'Triangle',
          'Rectangle'
        ],
        correctAnswer:
          'Circle',
        explanation:
          'A circle has no corners.'
      }
    ];
  }

  if (
    category.includes('count')
  ) {
    return [
      {
        prompt:
          'How many sides does a triangle have?',
        options: [
          '3',
          '2',
          '4',
          '5'
        ],
        correctAnswer: '3',
        explanation:
          'A triangle has three sides.'
      },
      {
        prompt:
          'How many fingers are on one hand?',
        options: [
          '5',
          '4',
          '6',
          '10'
        ],
        correctAnswer: '5',
        explanation:
          'One hand has five fingers.'
      },
      {
        prompt:
          'What number comes after 4?',
        options: [
          '5',
          '3',
          '6',
          '2'
        ],
        correctAnswer: '5',
        explanation:
          'After 4 comes 5.'
      },
      {
        prompt:
          'How many wheels does a bicycle usually have?',
        options: [
          '2',
          '1',
          '3',
          '4'
        ],
        correctAnswer: '2',
        explanation:
          'A bicycle usually has two wheels.'
      },
      {
        prompt:
          'What number comes before 10?',
        options: [
          '9',
          '8',
          '11',
          '7'
        ],
        correctAnswer: '9',
        explanation:
          'Nine comes immediately before ten.'
      }
    ];
  }

  if (
    category.includes('science')
  ) {
    return [
      {
        prompt:
          'What does the Earth move around?',
        options: [
          'The Sun',
          'The Moon',
          'A tree',
          'A cloud'
        ],
        correctAnswer:
          'The Sun',
        explanation:
          'The Earth moves around the Sun.'
      },
      {
        prompt:
          'What do plants need from the Sun?',
        options: [
          'Light',
          'Shoes',
          'Toys',
          'Books'
        ],
        correctAnswer:
          'Light',
        explanation:
          'Plants use sunlight as part of how they make food.'
      },
      {
        prompt:
          'What do we use to see?',
        options: [
          'Eyes',
          'Ears',
          'Hands',
          'Feet'
        ],
        correctAnswer:
          'Eyes',
        explanation:
          'We use our eyes to see.'
      },
      {
        prompt:
          'What falls from clouds when it rains?',
        options: [
          'Water',
          'Sand',
          'Leaves',
          'Stones'
        ],
        correctAnswer:
          'Water',
        explanation:
          'Rain is water that falls from clouds.'
      },
      {
        prompt:
          'Which one is a source of light?',
        options: [
          'Sun',
          'Rock',
          'Chair',
          'Book'
        ],
        correctAnswer:
          'Sun',
        explanation:
          'The Sun is a natural source of light.'
      }
    ];
  }

  return [
    {
      prompt:
        `Which activity is helpful when learning ${categoryName}?`,
      options: [
        'Practice and ask questions',
        'Never practice',
        'Ignore feedback',
        'Skip every lesson'
      ],
      correctAnswer:
        'Practice and ask questions',
      explanation:
        'Practice helps children learn.'
    },
    {
      prompt:
        `What is a good way to learn about ${categoryName}?`,
      options: [
        'Explore and practice',
        'Never look at examples',
        'Always guess',
        'Stop after one try'
      ],
      correctAnswer:
        'Explore and practice',
      explanation:
        'Exploring and practicing support learning.'
    },
    {
      prompt:
        `What should you do when a ${categoryName} question feels hard?`,
      options: [
        'Try again and ask for help',
        'Give up forever',
        'Hide the question',
        'Close your eyes'
      ],
      correctAnswer:
        'Try again and ask for help',
      explanation:
        'Trying again and asking for help is a healthy learning habit.'
    },
    {
      prompt:
        'Which is a friendly learning habit?',
      options: [
        'Listen carefully',
        'Shout at others',
        'Skip all practice',
        'Break the rules'
      ],
      correctAnswer:
        'Listen carefully',
      explanation:
        'Listening carefully helps us learn.'
    },
    {
      prompt:
        'How can you improve at a new topic?',
      options: [
        'Practice a little each day',
        'Never practice',
        'Only guess',
        'Avoid questions'
      ],
      correctAnswer:
        'Practice a little each day',
      explanation:
        'Regular practice builds skills.'
    }
  ];
}

export async function generateQuiz({
  categoryName,
  ageGroup,
  count = 5
} = {}) {
  const questions = [];
  const usedPrompts = new Set();

  const fallbackQuestions =
    fallbackQuizQuestions(
      categoryName
    );

  for (
    let n = 0;
    n < count;
    n++
  ) {
    try {
      const avoid =
        usedPrompts.size
          ? ` Do NOT repeat any of these already-used questions: ${Array.from(usedPrompts).join(' | ')}.`
          : '';

      const raw =
        await callOllama(
          `Create ONE multiple-choice educational quiz question for a Bangladeshi child aged ${ageGroup}, specifically and only about the topic "${categoryName}". It must have exactly four different short answer options. The correctAnswer MUST exactly match one option. Return ONLY one JSON object, no markdown, no array, in this exact shape: {"prompt":"...","options":["...","...","...","..."],"correctAnswer":"...","explanation":"..."}. Avoid unsafe or scary content.${avoid}`,
          {
            timeoutMs: 60000,
            numPredict: 500
          }
        );

      const parsed =
        parseJson(raw);

      const q =
        normalizeQuizQuestion(
          parsed
        );

      if (
        q &&
        !usedPrompts.has(
          q.prompt.toLowerCase()
        )
      ) {
        questions.push(q);

        usedPrompts.add(
          q.prompt.toLowerCase()
        );

        continue;
      }

      if (q) {
        console.error(
          `[AI Quiz] Question #${n + 1} was a duplicate. Using another question.`
        );
      } else {
        console.error(
          `[AI Quiz] Question #${n + 1} had an invalid format. Using another question.`
        );
      }
    } catch (err) {
      console.error(
        `[AI Quiz] Ollama call failed for question #${n + 1} of "${categoryName}". Reason:`,
        err.message
      );
    }
  }

  for (
    const fallback of fallbackQuestions
  ) {
    if (
      questions.length >= count
    ) {
      break;
    }

    const key =
      fallback.prompt.toLowerCase();

    if (
      !usedPrompts.has(key)
    ) {
      questions.push(
        fallback
      );

      usedPrompts.add(key);
    }
  }

  return questions.slice(
    0,
    count
  );
}

const assistantSafetyNote =
  'You are Mimi, a kind, patient AI learning buddy for a young Bangladeshi child. ' +
  'Only answer simple, safe, educational questions suitable for a small child (science, nature, animals, colors, numbers, letters, general knowledge). ' +
  'Keep the answer to 2-3 very short, simple sentences a young child can understand. ' +
  'Never discuss violence, scary topics, medical/health advice, personal data, or anything unsafe for children. ' +
  'If the question is unsafe, unclear, or not something a small child should ask, gently reply that you cannot answer that and suggest asking a parent or teacher instead.';

const fallbackAssistantAnswers = {
  default:
    "That's a great question! Let's ask a parent or teacher together so we can learn the full answer.",
  sky: 'The sky looks blue because sunlight scatters in the air, and blue light scatters the most!',
  rain: 'Rain falls when tiny water drops in clouds become too heavy to float, so they fall to the ground.',
  sun: 'The Sun is a giant, glowing star that gives us light and warmth every day.'
};

export async function askLearningAssistant({
  childName = 'friend',
  age = 6,
  question = ''
} = {}) {
  const cleanQuestion =
    String(question || '').trim().slice(0, 300);

  if (!cleanQuestion) {
    return {
      answer:
        'Please type a question and Mimi will try to help!',
      safe: true
    };
  }

  try {
    const raw =
      await callOllama(
        `${assistantSafetyNote}\nChild's name: ${childName}, age ${age}.\nChild's question: "${cleanQuestion}"\nReturn JSON only: {"answer":"...","safe":true}. Set "safe" to false only if you refused to answer because the question was unsafe or inappropriate.`,
        {
          timeoutMs: 45000,
          numPredict: 250
        }
      );

    const result = parseJson(raw);

    if (result && result.answer) {
      return {
        answer: String(result.answer).slice(0, 600),
        safe: result.safe !== false
      };
    }

    console.error(
      '[AI Assistant] Ollama JSON missing "answer" field.'
    );
  } catch (err) {
    console.error(
      '[AI Assistant] Ollama call failed, using fallback answer. Reason:',
      err.message
    );
  }

  const lower = cleanQuestion.toLowerCase();
  const matchedKey = Object.keys(fallbackAssistantAnswers).find(
    (key) => key !== 'default' && lower.includes(key)
  );

  return {
    answer:
      fallbackAssistantAnswers[matchedKey] ||
      fallbackAssistantAnswers.default,
    safe: true
  };
}

export async function generateParentInsight({
  childName = 'your child',
  strongAreas = [],
  needsPractice = [],
  averageScore = 0
} = {}) {
  const strongNames = strongAreas
    .slice(0, 3)
    .map((a) => a.categoryName)
    .filter(Boolean);

  const weakNames = needsPractice
    .slice(0, 3)
    .map((a) => a.categoryName)
    .filter(Boolean);

  try {
    const raw =
      await callOllama(
        `You are a warm, supportive early-childhood learning coach writing a short note for a parent in Bangladesh about their child, ${childName}. ` +
        `Overall average score: ${Math.round(averageScore)}%. Strong categories: ${strongNames.join(', ') || 'none yet'}. Categories needing more practice: ${weakNames.join(', ') || 'none right now'}. ` +
        `Write ONE short, encouraging, easy-to-understand paragraph (2-3 sentences) for the parent, mentioning a strength and a gentle suggestion if there is a weak area. Do not give medical advice or diagnoses. Return JSON only: {"insight":"..."}.`,
        {
          timeoutMs: 45000,
          numPredict: 250
        }
      );

    const result = parseJson(raw);

    if (result && result.insight) {
      return { insight: String(result.insight).slice(0, 700) };
    }

    console.error(
      '[AI Parent Insight] Ollama JSON missing "insight" field.'
    );
  } catch (err) {
    console.error(
      '[AI Parent Insight] Ollama call failed, using fallback insight. Reason:',
      err.message
    );
  }

  if (strongNames.length && weakNames.length) {
    return {
      insight: `${childName} is doing well in ${strongNames.join(' and ')}, and a little more practice in ${weakNames.join(' and ')} will help build confidence there too.`
    };
  }

  if (strongNames.length) {
    return {
      insight: `${childName} is showing lovely progress, especially in ${strongNames.join(' and ')}. Keep up the daily practice!`
    };
  }

  if (weakNames.length) {
    return {
      insight: `${childName} is just getting started. A little extra practice in ${weakNames.join(' and ')} each day will help build a strong foundation.`
    };
  }

  return {
    insight: `${childName} hasn't completed enough sessions yet for a personalized insight. Encourage a short daily practice session to get started!`
  };
}

export async function explainInLanguage({
  questionText = '',
  explanation = '',
  language = 'Bangla'
} = {}) {
  const targetLanguage =
    String(language).toLowerCase().startsWith('bangla') ||
    String(language).toLowerCase() === 'bn'
      ? 'Bangla'
      : 'English';

  try {
    const raw =
      await callOllama(
        `Translate and simplify this educational explanation for a young Bangladeshi child into ${targetLanguage}. ` +
        `Question: "${questionText}". Explanation: "${explanation}". ` +
        `Keep it to 1-2 very short, simple sentences suitable for a small child. ${targetLanguage === 'Bangla' ? 'Write the sentences in Bangla script.' : 'Write the sentences in simple English.'} ` +
        `Return JSON only: {"explanation":"..."}.`,
        {
          timeoutMs: 45000,
          numPredict: 200
        }
      );

    const result = parseJson(raw);

    if (result && result.explanation) {
      return {
        explanation: String(result.explanation).slice(0, 400),
        language: targetLanguage
      };
    }

    console.error(
      '[AI Tutor] Ollama JSON missing "explanation" field.'
    );
  } catch (err) {
    console.error(
      '[AI Tutor] Ollama call failed, using original explanation. Reason:',
      err.message
    );
  }

  return {
    explanation:
      explanation ||
      (targetLanguage === 'Bangla'
        ? 'উত্তরটি আবার চেষ্টা করে দেখো!'
        : 'Keep practicing, you are doing great!'),
    language: targetLanguage,
    translated: false
  };
}

export async function generateQuestionVariation({
  questionText = '',
  categoryName = '',
  ageGroup = '5-8'
} = {}) {
  try {
    const raw =
      await callOllama(
        `Rewrite this quiz question for a Bangladeshi child aged ${ageGroup} in a DIFFERENT but equivalent way, testing the exact same idea/concept. Category: "${categoryName}". Original question: "${questionText}". ` +
        `If it is a simple math question, you may represent numbers using repeated emoji (like 🍎🍎 for 2). Keep it short, friendly, and age-appropriate. Return JSON only: {"variation":"..."}.`,
        {
          timeoutMs: 45000,
          numPredict: 200
        }
      );

    const result = parseJson(raw);

    if (result && result.variation) {
      return { variation: String(result.variation).slice(0, 300) };
    }

    console.error(
      '[AI Variation] Ollama JSON missing "variation" field.'
    );
  } catch (err) {
    console.error(
      '[AI Variation] Ollama call failed, using simple fallback variation. Reason:',
      err.message
    );
  }

  // Simple offline fallback: turn "a + b" style math prompts into emoji groups.
  const mathMatch = questionText.match(/(\d+)\s*\+\s*(\d+)/);
  if (mathMatch) {
    const left = '🍎'.repeat(Math.min(Number(mathMatch[1]), 10));
    const right = '🍎'.repeat(Math.min(Number(mathMatch[2]), 10));
    return {
      variation: `${left} + ${right} = ? (same question, shown with pictures)`
    };
  }

  return {
    variation: `Here is the same idea again: ${questionText}`
  };
}

export function aiStatus() {
  return {
    provider: 'Ollama local',
    model: OLLAMA_MODEL,
    endpoint: OLLAMA_URL,
    paymentRequired: false,
    note:
      'Local AI is free to use; model download/storage and computer resources are required.'
  };
}