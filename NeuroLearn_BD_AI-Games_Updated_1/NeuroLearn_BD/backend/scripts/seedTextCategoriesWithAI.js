import { query } from '../config/db.js';
import { generateQuestionsWithAI } from '../services/aiQuestionService.js';


const TEXT_CATEGORY_CODES = [
  'colors',
  'shapes',
  'counting',
  'addition',
  'subtraction',
  'bangla-vocab',
  'gk-bd',
  'science-basic',
  'english-vocab'
];

async function getCategoryIdAndLevel(code) {
  const catRows = await query('SELECT id, name, age_group_code FROM categories WHERE code = ?', [code]);
  if (!catRows.length) {
    console.warn(`Category "${code}" not found — skipping (run the main schema.sql import first).`);
    return null;
  }
  const category = catRows[0];
  const levelRows = await query('SELECT id FROM learning_levels WHERE code = ?', [category.age_group_code]);
  const levelId = levelRows.length ? levelRows[0].id : null;
  return { categoryId: category.id, levelId, name: category.name, ageGroup: category.age_group_code };
}

async function reseedCategoryWithAI(code) {
  const info = await getCategoryIdAndLevel(code);
  if (!info) return;
  const { categoryId, levelId, name, ageGroup } = info;

  console.log(`Asking AI for 15 questions: "${name}" (age ${ageGroup})...`);
  const questions = await generateQuestionsWithAI({ categoryName: name, ageGroup, count: 15 });

  if (questions.length === 0) {
    console.warn(`AI returned no usable questions for "${code}" — leaving existing questions untouched.`);
    return;
  }

  await query('DELETE FROM questions WHERE category_id = ?', [categoryId]);

  for (const q of questions) {
    const result = await query(
      'INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, is_active) VALUES (?, ?, ?, NULL, NULL, NULL, 1)',
      [categoryId, levelId, q.prompt]
    );
    const questionId = result.insertId;

    let sortOrder = 1;
    for (const optionText of q.options) {
      const isCorrect = String(optionText) === String(q.correctAnswer) ? 1 : 0;
      await query(
        'INSERT INTO question_options (question_id, option_text, option_image, is_correct, sort_order) VALUES (?, ?, NULL, ?, ?)',
        [questionId, optionText, isCorrect, sortOrder]
      );
      sortOrder += 1;
    }
  }

  console.log(`✔ Saved ${questions.length} AI-generated questions for "${code}"`);
}

async function main() {
  console.log('Generating question banks with AI for all text-only categories...');
  for (const code of TEXT_CATEGORY_CODES) {
    await reseedCategoryWithAI(code);
  }
  console.log('AI question generation complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error('AI question seeding failed', err);
  process.exit(1);
});