import { Router } from 'express';
import { db } from '../data/store.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// GET /api/products  — list with optional filters
router.get('/', (req, res) => {
  let { category, search, minPrice, maxPrice, sort } = req.query;
  let products = [...db.products];

  if (category) products = products.filter(p => p.category === category);
  if (search)   products = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.tags.some(t => t.includes(search.toLowerCase()))
  );
  if (minPrice) products = products.filter(p => p.price >= Number(minPrice));
  if (maxPrice) products = products.filter(p => p.price <= Number(maxPrice));

  if (sort === 'price_asc')  products.sort((a, b) => a.price - b.price);
  if (sort === 'price_desc') products.sort((a, b) => b.price - a.price);
  if (sort === 'rating')     products.sort((a, b) => b.rating - a.rating);

  const categories = [...new Set(db.products.map(p => p.category))];
  res.json({ products, categories, total: products.length });
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ product });
});

export default router;
