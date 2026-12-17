import { query } from '../config/db.js';
import categoryContent from '../data/categoryContent.js';

async function getCategoryIdAndLevel(code) {
  const catRows = await query('SELECT id, age_group_code FROM categories WHERE code = ?', [code]);
  if (!catRows.length) {
    console.warn(`Category "${code}" not found — skipping (run the main schema.sql import first).`);
    return null;
  }
  const category = catRows[0];
  const levelRows = await query('SELECT id FROM learning_levels WHERE code = ?', [category.age_group_code]);
  const levelId = levelRows.length ? levelRows[0].id : null;
  return { categoryId: category.id, levelId };
}

async function reseedCategory(code, questions) {
  const info = await getCategoryIdAndLevel(code);
  if (!info) return;
  const { categoryId, levelId } = info;

 
  await query('DELETE FROM questions WHERE category_id = ?', [categoryId]);

  for (const q of questions) {
    const result = await query(
      'INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)',
      [categoryId, levelId, q.prompt, q.imageUrl || null, null, null]
    );
    const questionId = result.insertId;

    let sortOrder = 1;
    for (const optionText of q.options) {
      const isCorrect = String(optionText) === String(q.correctAnswer) ? 1 : 0;
      await query(
        'INSERT INTO question_options (question_id, option_text, option_image, is_correct, sort_order) VALUES (?, ?, ?, ?, ?)',
        [questionId, optionText, null, isCorrect, sortOrder]
      );
      sortOrder += 1;
    }
  }

  console.log(`Seeded ${questions.length} questions for category "${code}"`);
}

async function main() {
  console.log('Seeding 15 themed questions per category...');
  for (const [code, questions] of Object.entries(categoryContent)) {
    await reseedCategory(code, questions);
  }
  console.log('Category content seeding complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Category content seeding failed', err);
  process.exit(1);
});