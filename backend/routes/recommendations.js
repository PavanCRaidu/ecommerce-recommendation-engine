import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getRecommendations } from '../services/recommendationService.js';

const router = Router();

// GET /api/recommendations
router.get('/', authMiddleware, async (req, res) => {
  try {
    const budget = req.query.budget ? Number(req.query.budget) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 12;
    const result = await getRecommendations(req.user.id, { budgetOverride: budget, limit });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
