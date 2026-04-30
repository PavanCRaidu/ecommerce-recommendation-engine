import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import eventRoutes from './routes/events.js';
import recommendationRoutes from './routes/recommendations.js';

const app = express();
const PORT = 3000;

app.use(cors({ origin: '*' }));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/recommendations', recommendationRoutes);

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok', ts: Date.now() }));

// Serve React frontend
const __dirname = dirname(fileURLToPath(import.meta.url));
const frontendPath = join(__dirname, '../frontend');
app.use(express.static(frontendPath));
app.get('*', (_, res) => res.sendFile(join(frontendPath, 'index.html')));

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message ?? 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🚀  Recommendation Engine API running at http://localhost:${PORT}\n`);
  console.log('Demo credentials:');
  console.log('  alex@demo.com   / password123  (budget: $500, tech + books taste)');
  console.log('  priya@demo.com  / password123  (budget: $300, books + wellness taste)');
  console.log('  jordan@demo.com / password123  (budget: $1000, premium + sports taste)\n');
});

export default app;
