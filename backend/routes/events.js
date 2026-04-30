import { Router } from 'express';
import { db, addEvent, getUserEvents } from '../data/store.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// POST /api/events  — track a user interaction
router.post('/', authMiddleware, (req, res) => {
  const { productId, type } = req.body;
  const validTypes = ['view', 'cart', 'purchase'];
  if (!productId || !validTypes.includes(type)) {
    return res.status(400).json({ error: `type must be one of: ${validTypes.join(', ')}` });
  }
  if (!db.products.find(p => p.id === productId)) {
    return res.status(404).json({ error: 'Product not found' });
  }
  const event = addEvent(req.user.id, productId, type);
  res.status(201).json({ event });
});

// GET /api/events/me  — current user's events
router.get('/me', authMiddleware, (req, res) => {
  const events = getUserEvents(req.user.id)
    .sort((a, b) => b.ts - a.ts);

  const enriched = events.map(ev => ({
    ...ev,
    product: db.products.find(p => p.id === ev.productId)
  }));

  res.json({ events: enriched, total: enriched.length });
});

export default router;
