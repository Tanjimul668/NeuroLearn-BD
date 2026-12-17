import { getAdminOverview, getDashboardSummary, getRewardsOverview, getTeacherOverview, listParentAlerts, redeemRewardItem } from '../services/neurolearnService.js';

export async function childDashboard(req, res, next) {
  try {
    const summary = await getDashboardSummary(req.params.id);
    res.json(summary);
  } catch (error) {
    next(error);
  }
}

export async function parentDashboard(req, res, next) {
  try {
    const childId = req.query.childId || req.params.childId;
    const summary = await getDashboardSummary(childId);
    const alerts = await listParentAlerts(req.user.id);
    res.json({ ...summary, alerts });
  } catch (error) {
    next(error);
  }
}

export async function teacherDashboard(req, res, next) {
  try {
    const overview = await getTeacherOverview();
    // TeacherDashboardPage expects `students` to be the array of children, not the whole overview object.
    res.json({ students: overview.children, totalSessions: overview.totalSessions, learningAreas: overview.learningAreas, recentSessions: overview.recentSessions });
  } catch (error) {
    next(error);
  }
}

export async function adminDashboard(req, res, next) {
  try {
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error) {
    next(error);
  }
}

export async function rewardsOverview(req, res, next) {
  try {
    const childId = req.query.childId || req.params.childId;
    const rewards = await getRewardsOverview(childId);
    res.json(rewards);
  } catch (error) {
    next(error);
  }
}

export async function redeemReward(req, res, next) {
  try {
    const { childId, itemCode } = req.body;
    const rewards = await redeemRewardItem(childId, itemCode);
    res.json(rewards);
  } catch (error) {
    next(error);
  }
}