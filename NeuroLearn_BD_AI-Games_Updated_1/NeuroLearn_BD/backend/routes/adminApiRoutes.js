import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import { createCategory, createQuestion, deleteCategory, deleteQuestionById, generateCategoryImages, getCategories, getQuestions, getUsers, updateCategory, updateQuestion } from '../controllers/adminApiController.js';

const router = Router();

router.use(authenticateToken, requireRole('Admin'));

router.get('/users', getUsers);
router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/questions', getQuestions);
router.post('/questions', createQuestion);
router.put('/questions/:id', updateQuestion);
router.delete('/questions/:id', deleteQuestionById);


router.post('/generate-images/:code', generateCategoryImages);

export default router;