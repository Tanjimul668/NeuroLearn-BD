const fallbackStore = {
  users: [
    { id: 1, name: 'Admin User', email: 'admin@neurolearnbd.com', role: 'Admin' },
    { id: 2, name: 'Parent User', email: 'parent@neurolearnbd.com', role: 'Parent' }
  ],
  children: [
    { id: 1, name: 'Ayan', age: 7, parent_id: 2, learning_level: 'Beginner' },
    { id: 2, name: 'Maya', age: 6, parent_id: 2, learning_level: 'Intermediate' }
  ],
  videos: [
    { id: 1, title: 'What is Autism?', category: 'Autism Awareness', description: 'A simple introduction to autism for parents and teachers.', youtube_url: 'https://www.youtube.com/watch?v=JfN1P8mWv5A' },
    { id: 2, title: 'Communication Difficulties Explained', category: 'Communication', description: 'Helpful video about communication challenges in children.', youtube_url: 'https://www.youtube.com/watch?v=2x9vS2N2Pj4' },
    { id: 3, title: 'Social Interaction Basics', category: 'Social Skills', description: 'Easy guidance on supporting social interaction.', youtube_url: 'https://www.youtube.com/watch?v=3Q6M4uP6A0k' }
  ],
  screenings: [],
  learningAreas: [
    { id: 1, title: 'Bangla Alphabet', description: 'Letters and sounds for early Bangla reading confidence.', category: 'Language' },
    { id: 2, title: 'English Alphabet', description: 'Fun practice for letter names, sounds, and phonics.', category: 'Language' },
    { id: 3, title: 'Bangla Rhymes', description: 'Rhymes that build rhythm, vocabulary, and listening skills.', category: 'Music' },
    { id: 4, title: 'Stories', description: 'Simple story time to support imagination and comprehension.', category: 'Literacy' },
    { id: 5, title: 'Animals', description: 'Animal themes for naming, matching, and early vocabulary.', category: 'Science' },
    { id: 6, title: 'National Symbols', description: 'Explore Bangladesh’s national symbols in a child-friendly way.', category: 'Culture' }
  ],
  modules: [
    { id: 1, title: 'Communication Basics', category: 'Communication', description: 'Learn simple speaking and listening activities.' },
    { id: 2, title: 'Social Story Time', category: 'Social Interaction', description: 'Practice friendly conversation and turn-taking.' },
    { id: 3, title: 'Focus and Attention Game', category: 'Attention', description: 'Complete playful tasks designed to build focus.' }
  ]
};

export default fallbackStore;

const twemojiBase = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg';

function twemoji(codePoint) {
  return `${twemojiBase}/${codePoint}.svg`;
}

const quizBanks = {
  '2-3': [
    { id: 1, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f431'), options: ['cat', 'dog', 'ball', 'car'], correctAnswer: 'cat' },
    { id: 2, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f436'), options: ['fish', 'dog', 'apple', 'house'], correctAnswer: 'dog' },
    { id: 3, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f34e'), options: ['banana', 'car', 'apple', 'duck'], correctAnswer: 'apple' },
    { id: 4, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f34c'), options: ['flower', 'banana', 'fish', 'house'], correctAnswer: 'banana' },
    { id: 5, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('26bd'), options: ['ball', 'cat', 'duck', 'car'], correctAnswer: 'ball' },
    { id: 6, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f697'), options: ['car', 'fish', 'flower', 'apple'], correctAnswer: 'car' },
    { id: 7, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f41f'), options: ['fish', 'dog', 'banana', 'ball'], correctAnswer: 'fish' },
    { id: 8, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f33c'), options: ['house', 'flower', 'cat', 'car'], correctAnswer: 'flower' },
    { id: 9, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f986'), options: ['duck', 'dog', 'apple', 'fish'], correctAnswer: 'duck' },
    { id: 10, type: 'image', prompt: 'এই ছবিটা কী?', imageUrl: twemoji('1f3e0'), options: ['ball', 'house', 'car', 'flower'], correctAnswer: 'house' }
  ],
  '3-5': [
    {
      id: 1,
      type: 'options',
      prompt: 'Which one is a Bangla alphabet?',
      options: ['আ', 'A', '1', '9'],
      correctAnswer: 'আ'
    },
    {
      id: 2,
      type: 'options',
      prompt: 'Which one is an English alphabet?',
      options: ['ব', 'B', '২', 'চ'],
      correctAnswer: 'B'
    },
    {
      id: 3,
      type: 'options',
      prompt: 'Which activity helps with rhythm and memory?',
      options: ['Bangla Rhymes', 'Sleeping', 'Jumping only', 'Watching ads'],
      correctAnswer: 'Bangla Rhymes'
    },
    {
      id: 4,
      type: 'options',
      prompt: 'Which one is a Bangladeshi animal?',
      options: ['Tiger', 'Penguin', 'Polar bear', 'Kangaroo'],
      correctAnswer: 'Tiger'
    },
    {
      id: 5,
      type: 'options',
      prompt: 'Which one is a national symbol of Bangladesh?',
      options: ['Shapla', 'Rose', 'Tulip', 'Sunflower'],
      correctAnswer: 'Shapla'
    },
    {
      id: 6,
      type: 'options',
      prompt: 'Which one is part of local culture?',
      options: ['Pohela Boishakh', 'Snow festival', 'Halloween', 'Thanksgiving'],
      correctAnswer: 'Pohela Boishakh'
    },
    {
      id: 7,
      type: 'options',
      prompt: 'Which one is a simple Bangla story activity?',
      options: ['Story time', 'Car racing', 'Chess tournament', 'Typing test'],
      correctAnswer: 'Story time'
    },
    {
      id: 8,
      type: 'options',
      prompt: 'Which one helps a child learn English letters?',
      options: ['English Alphabet', 'Football', 'Rainy day', 'Cooking'],
      correctAnswer: 'English Alphabet'
    },
    {
      id: 9,
      type: 'options',
      prompt: 'Which one is an animal?',
      options: ['Cat', 'Table', 'Book', 'Road'],
      correctAnswer: 'Cat'
    },
    {
      id: 10,
      type: 'options',
      prompt: 'Which one is a fruit?',
      options: ['Apple', 'Chair', 'Cloud', 'Door'],
      correctAnswer: 'Apple'
    }
  ],
  '5-8': [
    {
      id: 1,
      type: 'options',
      prompt: 'Choose the correct Bangla letter for a child who can recognize alphabets.',
      options: ['আ', 'A', 'X', '7'],
      correctAnswer: 'আ'
    },
    {
      id: 2,
      type: 'options',
      prompt: 'Which word starts with the English letter B?',
      options: ['Ball', 'Apple', 'Cat', 'Fish'],
      correctAnswer: 'Ball'
    },
    {
      id: 3,
      type: 'options',
      prompt: 'What helps a child understand a short story?',
      options: ['Listening and answering', 'Only sleeping', 'Only jumping', 'Only drawing'],
      correctAnswer: 'Listening and answering'
    },
    {
      id: 4,
      type: 'options',
      prompt: 'Which one is a good attention-building activity?',
      options: ['Spot the difference', 'Random shouting', 'No watching', 'Running away'],
      correctAnswer: 'Spot the difference'
    },
    {
      id: 5,
      type: 'options',
      prompt: 'Which one is a national symbol of Bangladesh?',
      options: ['Shapla', 'Rose', 'Lily', 'Sunflower'],
      correctAnswer: 'Shapla'
    },
    {
      id: 6,
      type: 'options',
      prompt: 'Which one shows local culture?',
      options: ['Traditional dress', 'Spacesuit', 'Helmet', 'Winter coat'],
      correctAnswer: 'Traditional dress'
    },
    {
      id: 7,
      type: 'options',
      prompt: 'Which one is a Bangladeshi animal?',
      options: ['Royal Bengal Tiger', 'Polar Bear', 'Koala', 'Panda'],
      correctAnswer: 'Royal Bengal Tiger'
    },
    {
      id: 8,
      type: 'options',
      prompt: 'Which activity improves memory and language together?',
      options: ['Bangla Rhymes', 'Silent staring', 'Noise only', 'No practice'],
      correctAnswer: 'Bangla Rhymes'
    },
    {
      id: 9,
      type: 'options',
      prompt: 'Which one is likely to be in a learning story book?',
      options: ['Picture and text', 'Only numbers', 'Only buttons', 'Only stickers'],
      correctAnswer: 'Picture and text'
    },
    {
      id: 10,
      type: 'options',
      prompt: 'Which one is a healthy learning habit?',
      options: ['Practice every day', 'Skip all activities', 'Never listen', 'Ignore questions'],
      correctAnswer: 'Practice every day'
    }
  ]
};

const quizGameBanks = {
  'bangla-alphabet': [
    { id: 1, type: 'options', prompt: 'Which one is the Bangla letter A?', options: ['আ', 'A', 'B', '1'], correctAnswer: 'আ' },
    { id: 2, type: 'options', prompt: 'Which one is a Bangla letter?', options: ['আ', 'Dog', 'Apple', 'Blue'], correctAnswer: 'আ' },
    { id: 3, type: 'options', prompt: 'Which letter comes first in Bangla alphabet play?', options: ['আ', 'চ', 'ম', 'শ'], correctAnswer: 'আ' },
    { id: 4, type: 'options', prompt: 'Pick the Bangla letter from the list.', options: ['A', 'B', 'আ', 'C'], correctAnswer: 'আ' },
    { id: 5, type: 'options', prompt: 'Which symbol is a Bangla letter?', options: ['আ', '?', '7', '$'], correctAnswer: 'আ' },
    { id: 6, type: 'options', prompt: 'Which one is written in Bangla?', options: ['আ', 'Cat', 'Red', 'Five'], correctAnswer: 'আ' },
    { id: 7, type: 'options', prompt: 'Select the Bangla alphabet option.', options: ['আ', 'Z', '9', 'Ball'], correctAnswer: 'আ' },
    { id: 8, type: 'options', prompt: 'Which one matches Bangla letters learning?', options: ['আ', 'Car', 'Blue', 'Circle'], correctAnswer: 'আ' }
  ],
  'animal-matching': [
    { id: 1, type: 'options', prompt: 'Which animal says meow?', options: ['Cat', 'Dog', 'Cow', 'Duck'], correctAnswer: 'Cat' },
    { id: 2, type: 'options', prompt: 'Which animal says woof?', options: ['Dog', 'Fish', 'Bird', 'Horse'], correctAnswer: 'Dog' },
    { id: 3, type: 'options', prompt: 'Which one is a farm animal?', options: ['Cow', 'Lion', 'Eagle', 'Shark'], correctAnswer: 'Cow' },
    { id: 4, type: 'options', prompt: 'Which animal lives in water?', options: ['Fish', 'Cat', 'Monkey', 'Tiger'], correctAnswer: 'Fish' },
    { id: 5, type: 'options', prompt: 'Which animal has stripes?', options: ['Tiger', 'Goat', 'Rabbit', 'Parrot'], correctAnswer: 'Tiger' },
    { id: 6, type: 'options', prompt: 'Which animal can fly?', options: ['Bird', 'Dog', 'Cat', 'Cow'], correctAnswer: 'Bird' },
    { id: 7, type: 'options', prompt: 'Which animal is big and has a trunk?', options: ['Elephant', 'Fish', 'Frog', 'Mouse'], correctAnswer: 'Elephant' },
    { id: 8, type: 'options', prompt: 'Which animal hops?', options: ['Rabbit', 'Horse', 'Snake', 'Bear'], correctAnswer: 'Rabbit' }
  ],
  'color-shape-play': [
    { id: 1, type: 'options', prompt: 'Which one is red?', options: ['Apple', 'Banana', 'Sky', 'Leaf'], correctAnswer: 'Apple' },
    { id: 2, type: 'options', prompt: 'Which one is blue?', options: ['Sky', 'Orange', 'Grass', 'Fire'], correctAnswer: 'Sky' },
    { id: 3, type: 'options', prompt: 'Which shape has three sides?', options: ['Triangle', 'Circle', 'Square', 'Star'], correctAnswer: 'Triangle' },
    { id: 4, type: 'options', prompt: 'Which shape has four equal sides?', options: ['Square', 'Circle', 'Oval', 'Heart'], correctAnswer: 'Square' },
    { id: 5, type: 'options', prompt: 'Which color is like the sun?', options: ['Yellow', 'Blue', 'Green', 'Purple'], correctAnswer: 'Yellow' },
    { id: 6, type: 'options', prompt: 'Which shape is round?', options: ['Circle', 'Triangle', 'Rectangle', 'Diamond'], correctAnswer: 'Circle' },
    { id: 7, type: 'options', prompt: 'Which one is green?', options: ['Leaf', 'Milk', 'Snow', 'Brick'], correctAnswer: 'Leaf' },
    { id: 8, type: 'options', prompt: 'Which shape has corners?', options: ['Square', 'Circle', 'Oval', 'Ball'], correctAnswer: 'Square' }
  ]
};

// Expose quiz banks on the exported fallbackStore so other modules can use larger question sets
fallbackStore.quizBanks = quizBanks;
fallbackStore.quizGameBanks = quizGameBanks;

function cloneQuestion(question) {
  return {
    ...question,
    options: question.options ? [...question.options] : undefined
  };
}

function shuffleArray(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function normalizeAgeGroup(ageGroup) {
  if (ageGroup === '2-3' || ageGroup === '3-5' || ageGroup === '5-8') {
    return ageGroup;
  }

  return '3-5';
}

function normalizeGameType(gameType) {
  if (gameType === 'bangla-alphabet' || gameType === 'animal-matching' || gameType === 'color-shape-play') {
    return gameType;
  }

  return 'bangla-alphabet';
}

export function getQuizQuestionsForAgeGroup(ageGroup) {
  const normalizedAgeGroup = normalizeAgeGroup(ageGroup);
  return shuffleArray(quizBanks[normalizedAgeGroup]).map((question, index) => ({
    ...cloneQuestion(question),
    id: index + 1
  }));
}

export function getQuizQuestionsForGame(gameType, count = 5) {
  const normalizedGameType = normalizeGameType(gameType);
  const shuffledQuestions = shuffleArray(quizGameBanks[normalizedGameType]);
  const selectedQuestions = shuffledQuestions.slice(0, Math.max(1, Math.min(count, shuffledQuestions.length)));

  return selectedQuestions.map((question, index) => ({
    ...cloneQuestion(question),
    id: index + 1
  }));
}

export function getQuizQuestionsForGameWithExclusions(gameType, count = 5, excludedIds = []) {
  const normalizedGameType = normalizeGameType(gameType);
  const excludedSet = new Set(excludedIds.map((value) => Number.parseInt(value, 10)).filter(Number.isFinite));
  const availableQuestions = quizGameBanks[normalizedGameType].filter((question) => !excludedSet.has(question.id));
  const pool = availableQuestions.length > 0 ? availableQuestions : quizGameBanks[normalizedGameType];
  const selectedQuestions = shuffleArray(pool).slice(0, Math.max(1, Math.min(count, pool.length)));

  return selectedQuestions.map((question, index) => ({
    ...cloneQuestion(question),
    id: index + 1,
    sourceId: question.id
  }));
}

export function getQuizGameTypes() {
  return [
    { value: 'bangla-alphabet', label: 'Bangla alphabet game', description: 'Pick the Bangla letters in different ways.' },
    { value: 'animal-matching', label: 'Animal matching', description: 'Match animals with sounds and clues.' },
    { value: 'color-shape-play', label: 'Color and shape play', description: 'Choose colors and shapes through fun prompts.' }
  ];
}

export function getQuizBankForAgeGroup(ageGroup) {
  return quizBanks[normalizeAgeGroup(ageGroup)];
}

export function getFallbackStore() {
  return fallbackStore;
}

export function createFallbackUser(userData) {
  const user = { id: Date.now(), ...userData };
  fallbackStore.users.push(user);
  return user;
}

export function createFallbackChild(childData) {
  const child = { id: Date.now(), ...childData };
  fallbackStore.children.push(child);
  return child;
}

export function createFallbackVideo(videoData) {
  const video = { id: Date.now(), ...videoData };
  fallbackStore.videos.push(video);
  return video;
}

export function createFallbackScreening(screeningData) {
  const screening = { id: Date.now(), ...screeningData };
  fallbackStore.screenings.push(screening);
  return screening;
}

export function getFallbackDashboard() {
  const [firstChild] = fallbackStore.children;
  return {
    childName: firstChild?.name || 'Ayan',
    weeklyGoal: 'Complete one rhyme, one story, and one puzzle.',
    progress: {
      stories: 72,
      rhymes: 85,
      games: 64
    },
    activities: ['Bangla alphabet game', 'Animal matching', 'Color and shape play'],
    recommendations: ['Keep reading short stories each day.', 'Practice one rhyme in the morning.']
  };
}
