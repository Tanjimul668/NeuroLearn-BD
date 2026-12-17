import { deleteQuestion, listCategoriesWithCounts, listQuestions, listUsers, upsertQuestion } from '../services/neurolearnService.js';
import { query } from '../config/db.js';
import { generateImagesForCategory } from '../scripts/seedImagesWithAI.js';

export async function generateCategoryImages(req, res, next) {
  try {
    const { code } = req.params;
    const force = req.query.force === 'true';
    const includeOptions = req.query.withOptions === 'true';
    const result = await generateImagesForCategory(code, { force, includeOptions });
    res.json({ message: `Generated ${result.generated} new AI image(s) for "${code}"`, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getUsers(req, res, next) {
  try {
    const users = await listUsers();
    res.json({ users });
  } catch (error) {
    next(error);
  }
}

export async function getCategories(req, res, next) {
  try {
    const categories = await listCategoriesWithCounts();
    res.json({ categories });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { code, name, description, icon, ageGroup, sortOrder } = req.body;
    const result = await query(
      `INSERT INTO categories (code, name, description, icon, age_group_code, sort_order, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, NOW())`,
      [code, name, description || '', icon || 'sparkles', ageGroup, sortOrder || 0]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    next(error);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { code, name, description, icon, ageGroup, sortOrder, isActive } = req.body;
    await query(
      `UPDATE categories SET code = ?, name = ?, description = ?, icon = ?, age_group_code = ?, sort_order = ?, is_active = ?, updated_at = NOW() WHERE id = ?`,
      [code, name, description || '', icon || 'sparkles', ageGroup, sortOrder || 0, isActive ? 1 : 0, req.params.id]
    );
    res.json({ message: 'Category updated' });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    await query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ message: 'Category deleted' });
  } catch (error) {
    next(error);
  }
}

export async function getQuestions(req, res, next) {
  try {
    const questions = await listQuestions(req.query);
    res.json({ questions });
  } catch (error) {
    next(error);
  }
}

export async function createQuestion(req, res, next) {
  try {
    const result = await upsertQuestion(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateQuestion(req, res, next) {
  try {
    const result = await upsertQuestion({ ...req.body, id: req.params.id });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function deleteQuestionById(req, res, next) {
  try {
    await deleteQuestion(req.params.id);
    res.json({ message: 'Question deleted' });
  } catch (error) {
    next(error);
  }
}