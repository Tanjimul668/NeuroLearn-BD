// Educational Games configuration.
// All games are deterministic — no AI scoring. Backend validates all answers
// (or, for open-ended interactive games like Memory/Sequence, backend grades
// the child's reported result against the same deterministic round data).
// Games are completely separate from quiz points; they have their own
// reward system (score out of 100, pass at 60).
//
// Every age level (learning_levels: 2-3, 3-5, 5-8) has exactly THREE games,
// and each of the three uses a DIFFERENT game mechanic (`type`) so a level
// never feels like the same game reskinned three times:
//   2-3  -> matching (tap),        memory (flip cards),      sort (drag/tap-to-place)
//   3-5  -> matching (tap),        counting (tap-select),    sequence (Simon-says recall)
//   5-8  -> math (tap-select),     order (tap-in-order),     memory (harder: digit<->word)

// ----------------------------------------------------------------------------
// LEVEL 2-3 (Toddler)
// ----------------------------------------------------------------------------

// Fruit Matching: show a fruit, child picks matching fruit from 4 choices
export const FRUIT_MATCHING = {
  code: 'fruit-matching',
  type: 'matching',
  title: '🍎 Fruit Matching',
  ageGroup: '2-3',
  rounds: 5,
  fruits: [
    { name: 'Apple', emoji: '🍎', id: 'apple' },
    { name: 'Banana', emoji: '🍌', id: 'banana' },
    { name: 'Orange', emoji: '🍊', id: 'orange' },
    { name: 'Strawberry', emoji: '🍓', id: 'strawberry' },
    { name: 'Grapes', emoji: '🍇', id: 'grapes' },
    { name: 'Watermelon', emoji: '🍉', id: 'watermelon' },
    { name: 'Mango', emoji: '🥭', id: 'mango' },
    { name: 'Pineapple', emoji: '🍍', id: 'pineapple' }
  ]
};

// Memory Match: classic concentration game — flip cards, find matching pairs
export const MEMORY_MATCH = {
  code: 'memory-match',
  type: 'memory',
  title: '🃏 Memory Match',
  ageGroup: '2-3',
  rounds: 1, // one full board per attempt
  pairs: 3, // 3 pairs = 6 cards
  pairMode: 'identical', // both cards of a pair show the same symbol
  items: [
    { id: 'apple', label: 'Apple', symbol: '🍎' },
    { id: 'banana', label: 'Banana', symbol: '🍌' },
    { id: 'orange', label: 'Orange', symbol: '🍊' },
    { id: 'grapes', label: 'Grapes', symbol: '🍇' },
    { id: 'strawberry', label: 'Strawberry', symbol: '🍓' },
    { id: 'star', label: 'Star', symbol: '⭐' }
  ]
};

// Shape Sorter: tap a shape, then tap the bin it belongs in
export const SHAPE_SORTER = {
  code: 'shape-sorter',
  type: 'sort',
  title: '🔷 Shape Sorter',
  ageGroup: '2-3',
  rounds: 3,
  itemsPerRound: 4, // one item per bin, every round
  bins: [
    { id: 'circle', emoji: '⚪', label: 'Circles' },
    { id: 'square', emoji: '⬜', label: 'Squares' },
    { id: 'triangle', emoji: '🔺', label: 'Triangles' },
    { id: 'star', emoji: '✨', label: 'Stars' }
  ],
  items: [
    { id: 'c1', emoji: '🔵', label: 'Circle', binId: 'circle' },
    { id: 'c2', emoji: '🟢', label: 'Circle', binId: 'circle' },
    { id: 's1', emoji: '🟥', label: 'Square', binId: 'square' },
    { id: 's2', emoji: '🟧', label: 'Square', binId: 'square' },
    { id: 't1', emoji: '🔺', label: 'Triangle', binId: 'triangle' },
    { id: 't2', emoji: '🔻', label: 'Triangle', binId: 'triangle' },
    { id: 'st1', emoji: '⭐', label: 'Star', binId: 'star' },
    { id: 'st2', emoji: '🌟', label: 'Star', binId: 'star' }
  ]
};

// ----------------------------------------------------------------------------
// LEVEL 3-5 (Preschool)
// ----------------------------------------------------------------------------

// Color Matching: show a target color, child picks matching color from choices
export const COLOR_MATCHING = {
  code: 'color-matching',
  type: 'matching',
  title: '🎨 Color Matching',
  ageGroup: '3-5',
  rounds: 5,
  colors: [
    { name: 'Red', hex: '#EF4444', id: 'red' },
    { name: 'Blue', hex: '#3B82F6', id: 'blue' },
    { name: 'Yellow', hex: '#FBBF24', id: 'yellow' },
    { name: 'Green', hex: '#10B981', id: 'green' },
    { name: 'Purple', hex: '#A78BFA', id: 'purple' },
    { name: 'Orange', hex: '#F97316', id: 'orange' }
  ]
};

// Counting: show objects, child counts and selects the correct number
export const COUNTING_GAME = {
  code: 'counting-game',
  type: 'counting',
  title: '🔢 Counting',
  ageGroup: '3-5',
  rounds: 5,
  minCount: 1,
  maxCount: 10,
  objects: ['⭐', '🎈', '🍎', '🌟', '❤️', '💫']
};

// Pattern Repeat (Simon Says): watch a sequence light up, then repeat it.
// Sequence length grows each round — a real working-memory game, not an MCQ.
export const PATTERN_SEQUENCE = {
  code: 'pattern-sequence',
  type: 'sequence',
  title: '🎵 Pattern Repeat',
  ageGroup: '3-5',
  rounds: 5,
  startLength: 2,
  maxLength: 6,
  buttons: [
    { id: 'red', color: '#EF4444', emoji: '🔴' },
    { id: 'blue', color: '#3B82F6', emoji: '🔵' },
    { id: 'yellow', color: '#FBBF24', emoji: '🟡' },
    { id: 'green', color: '#10B981', emoji: '🟢' }
  ]
};

// Legacy — kept for backward compatibility, but deactivated in the database
// seed (see schema.sql) since it is the same tap-match mechanic as
// fruit/color matching. A level should never have two games of one kind.
export const ANIMAL_MATCHING = {
  code: 'animal-matching',
  type: 'matching',
  title: '🐶 Animal Game',
  ageGroup: '3-5',
  rounds: 5,
  animals: [
    { name: 'Dog', emoji: '🐶', id: 'dog' },
    { name: 'Cat', emoji: '🐱', id: 'cat' },
    { name: 'Lion', emoji: '🦁', id: 'lion' },
    { name: 'Elephant', emoji: '🐘', id: 'elephant' },
    { name: 'Butterfly', emoji: '🦋', id: 'butterfly' },
    { name: 'Bird', emoji: '🐦', id: 'bird' },
    { name: 'Fish', emoji: '🐠', id: 'fish' },
    { name: 'Penguin', emoji: '🐧', id: 'penguin' }
  ]
};

// ----------------------------------------------------------------------------
// LEVEL 5-8 (Early School)
// ----------------------------------------------------------------------------

// Simple Math: very basic addition and subtraction for ages 5-8
export const SIMPLE_MATH = {
  code: 'simple-math',
  type: 'math',
  title: '➕ Simple Math',
  ageGroup: '5-8',
  rounds: 5,
  minNum: 1,
  maxNum: 10,
  operations: ['add', 'subtract']
};

// Number Order: numbers appear scrambled, child taps them smallest -> largest
export const NUMBER_ORDER = {
  code: 'number-order',
  type: 'order',
  title: '🔢 Number Order',
  ageGroup: '5-8',
  rounds: 4,
  itemCount: 5,
  baseMax: 20, // round 1 draws numbers from 1..20
  rangeGrowth: 10 // each later round widens the range by +10
};

// Memory Master: harder memory game — match a digit card to its word card
// (e.g. "3️⃣" <-> "Three") instead of two identical icons.
export const MEMORY_MASTER = {
  code: 'memory-master',
  type: 'memory',
  title: '🧠 Memory Master',
  ageGroup: '5-8',
  rounds: 1,
  pairs: 4, // 4 pairs = 8 cards
  pairMode: 'digit-word',
  items: [
    { id: '1', digit: '1️⃣', word: 'One' },
    { id: '2', digit: '2️⃣', word: 'Two' },
    { id: '3', digit: '3️⃣', word: 'Three' },
    { id: '4', digit: '4️⃣', word: 'Four' },
    { id: '5', digit: '5️⃣', word: 'Five' },
    { id: '6', digit: '6️⃣', word: 'Six' },
    { id: '7', digit: '7️⃣', word: 'Seven' },
    { id: '8', digit: '8️⃣', word: 'Eight' }
  ]
};

// All games registered
export const ALL_GAMES = [
  FRUIT_MATCHING,
  MEMORY_MATCH,
  SHAPE_SORTER,
  COLOR_MATCHING,
  COUNTING_GAME,
  PATTERN_SEQUENCE,
  ANIMAL_MATCHING, // deactivated in DB seed — kept here only for compatibility
  SIMPLE_MATH,
  NUMBER_ORDER,
  MEMORY_MASTER
];

// Find game by code
export function getGameConfig(gameCode) {
  return ALL_GAMES.find((g) => g.code === gameCode);
}

// Scoring: every game is out of 100 points, split evenly across its rounds
// (a 1-round game like Memory can score anywhere from 0-100 in that round).
export const GAME_MAX_SCORE = 100;
export const GAME_PASSING_SCORE = 60; // 60% needed to pass
