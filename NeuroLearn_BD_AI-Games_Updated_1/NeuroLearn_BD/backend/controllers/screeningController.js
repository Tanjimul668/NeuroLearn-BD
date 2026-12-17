import { getDb, getDbError } from '../config/db.js';

export async function submitScreening(req, res) {
  try {
    const db = await getDb();
    const { child_id, scores } = req.body;

    if (!Array.isArray(scores) || scores.length === 0) {
      return res.status(400).json({ error: 'Scores are required.' });
    }

    const total = scores.reduce((sum, score) => sum + score, 0);
    const average = total / scores.length;

    let risk = 'Low Risk';
    let recommendation = 'Recommended Path: Foundation Learning';
    let category = 'Communication';

    if (average >= 7) {
      risk = 'High Risk';
      recommendation = 'Recommended Path: Guided Support & Parent Coaching';
      category = 'Attention';
    } else if (average >= 4) {
      risk = 'Moderate Risk';
      recommendation = 'Recommended Path: Structured Practice & Extra Support';
      category = 'Social Interaction';
    }

    const warningMessage = 'This child may have some learning or developmental difficulties. This is NOT a medical diagnosis. Please consult a qualified healthcare professional.';

    await db.execute(
      'INSERT INTO screening_results (child_id, average_score, risk_level, recommendation, warning_message, category) VALUES (?, ?, ?, ?, ?, ?)',
      [child_id, average, risk, recommendation, warningMessage, category]
    );

    res.json({ risk, recommendation, warningMessage, average, category });
  } catch (error) {
    if (getDbError()) {
      const total = req.body.scores.reduce((sum, score) => sum + score, 0);
      const average = total / req.body.scores.length;
      return res.json({
        risk: average >= 7 ? 'High Risk' : average >= 4 ? 'Moderate Risk' : 'Low Risk',
        recommendation: average >= 7 ? 'Recommended Path: Guided Support & Parent Coaching' : average >= 4 ? 'Recommended Path: Structured Practice & Extra Support' : 'Recommended Path: Foundation Learning',
        warningMessage: 'This child may have some learning or developmental difficulties. This is NOT a medical diagnosis. Please consult a qualified healthcare professional.',
        average,
        category: average >= 7 ? 'Attention' : average >= 4 ? 'Social Interaction' : 'Communication'
      });
    }
    res.status(500).json({ error: error.message });
  }
}
