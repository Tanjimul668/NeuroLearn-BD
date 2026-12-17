import { buyPremiumSticker, createChildProfile, getChildProfile, getStickerOverview, listChildren } from '../services/neurolearnService.js';

export async function createChild(req, res, next) {
  try {
    const parentId = req.user.id;
    const result = await createChildProfile({ parentId, ...req.body });
    res.status(201).json({ child: result });
  } catch (error) {
    next(error);
  }
}

export async function getChildren(req, res, next) {
  try {
    const children = await listChildren(req.user.id);
    res.json({ children });
  } catch (error) {
    next(error);
  }
}

export async function getChild(req, res, next) {
  try {
    const child = await getChildProfile(req.params.id);
    if (!child) {
      return res.status(404).json({ message: 'Child not found' });
    }

    res.json({ child });
  } catch (error) {
    next(error);
  }
}

export async function getChildStickers(req, res, next) {
  try {
    const overview = await getStickerOverview(req.params.id);
    res.json(overview);
  } catch (error) {
    next(error);
  }
}

export async function buyChildSticker(req, res, next) {
  try {
    const { stickerCode } = req.body || {};
    const overview = await buyPremiumSticker(req.params.id, stickerCode);
    res.json(overview);
  } catch (error) {
    next(error);
  }
}