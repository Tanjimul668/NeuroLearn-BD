import express from 'express';
import { createChild, getChildren } from '../controllers/childController.js';

const router = express.Router();

router.get('/', getChildren);
router.post('/', createChild);

export default router;
