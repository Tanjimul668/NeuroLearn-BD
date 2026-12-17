import express from 'express';
import { submitScreening } from '../controllers/screeningController.js';

const router = express.Router();

router.post('/', submitScreening);

export default router;
