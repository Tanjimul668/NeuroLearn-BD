import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import { buyChildSticker, createChild, getChild, getChildren, getChildStickers } from '../controllers/childApiController.js';

const router = Router();

router.use(authenticateToken);

router.get('/', requireRole('Parent', 'Admin'), getChildren);
router.post('/', requireRole('Parent', 'Admin'), createChild);
router.get('/:id', requireRole('Parent', 'Teacher', 'Admin'), getChild);
router.get('/:id/stickers', requireRole('Parent', 'Teacher', 'Admin'), getChildStickers);
router.post('/:id/stickers/buy', requireRole('Parent', 'Admin'), buyChildSticker);

export default router;