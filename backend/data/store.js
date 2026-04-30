// In-memory data store (replaces MongoDB + Redis for zero-setup demo)
import { v4 as uuidv4 } from 'uuid';

export const db = {
  users: [],
  products: [],
  events: [],       // { userId, productId, type: 'view'|'cart'|'purchase', ts }
  sessions: {}      // token -> userId
};

// ── Seed Products ──────────────────────────────────────────────
const categories = ['Electronics', 'Books', 'Fashion', 'Sports', 'Home', 'Beauty'];

const seedProducts = [
  // Electronics
  { id: 'p1',  name: 'Wireless Noise-Cancelling Headphones', category: 'Electronics', price: 299, rating: 4.7, tags: ['audio','wireless','premium'], stock: 45, image: '🎧' },
  { id: 'p2',  name: 'Mechanical Keyboard RGB', category: 'Electronics', price: 149, rating: 4.5, tags: ['keyboard','gaming','rgb'], stock: 30, image: '⌨️' },
  { id: 'p3',  name: 'Ultrawide 34" Monitor', category: 'Electronics', price: 699, rating: 4.8, tags: ['monitor','productivity','display'], stock: 12, image: '🖥️' },
  { id: 'p4',  name: 'Smart Watch Pro', category: 'Electronics', price: 399, rating: 4.6, tags: ['wearable','health','wireless'], stock: 60, image: '⌚' },
  { id: 'p5',  name: 'Portable Bluetooth Speaker', category: 'Electronics', price: 89, rating: 4.3, tags: ['audio','portable','wireless'], stock: 80, image: '🔊' },
  // Books
  { id: 'p6',  name: 'Clean Code: A Handbook', category: 'Books', price: 39, rating: 4.9, tags: ['programming','software','learning'], stock: 100, image: '📗' },
  { id: 'p7',  name: 'Designing Data-Intensive Applications', category: 'Books', price: 55, rating: 4.9, tags: ['programming','systems','learning'], stock: 85, image: '📘' },
  { id: 'p8',  name: 'The Pragmatic Programmer', category: 'Books', price: 45, rating: 4.8, tags: ['programming','career','learning'], stock: 90, image: '📙' },
  { id: 'p9',  name: 'Atomic Habits', category: 'Books', price: 18, rating: 4.7, tags: ['self-help','productivity','habits'], stock: 200, image: '📕' },
  // Fashion
  { id: 'p10', name: 'Premium Leather Sneakers', category: 'Fashion', price: 179, rating: 4.4, tags: ['shoes','leather','premium'], stock: 40, image: '👟' },
  { id: 'p11', name: 'Merino Wool Sweater', category: 'Fashion', price: 129, rating: 4.6, tags: ['clothing','wool','premium'], stock: 55, image: '🧥' },
  { id: 'p12', name: 'Minimalist Watch', category: 'Fashion', price: 249, rating: 4.5, tags: ['watch','minimalist','premium'], stock: 25, image: '🕐' },
  // Sports
  { id: 'p13', name: 'Yoga Mat Premium', category: 'Sports', price: 79, rating: 4.6, tags: ['yoga','fitness','health'], stock: 120, image: '🧘' },
  { id: 'p14', name: 'Running Shoes Ultra', category: 'Sports', price: 159, rating: 4.7, tags: ['running','shoes','fitness'], stock: 70, image: '👠' },
  { id: 'p15', name: 'Resistance Bands Set', category: 'Sports', price: 35, rating: 4.4, tags: ['fitness','strength','health'], stock: 150, image: '💪' },
  // Home
  { id: 'p16', name: 'Espresso Machine', category: 'Home', price: 449, rating: 4.8, tags: ['coffee','kitchen','premium'], stock: 20, image: '☕' },
  { id: 'p17', name: 'Air Purifier HEPA', category: 'Home', price: 199, rating: 4.5, tags: ['health','home','air'], stock: 35, image: '💨' },
  { id: 'p18', name: 'Smart LED Desk Lamp', category: 'Home', price: 69, rating: 4.3, tags: ['lighting','smart','productivity'], stock: 90, image: '💡' },
  // Beauty
  { id: 'p19', name: 'Vitamin C Serum', category: 'Beauty', price: 49, rating: 4.6, tags: ['skincare','vitamin','health'], stock: 110, image: '✨' },
  { id: 'p20', name: 'Jade Facial Roller', category: 'Beauty', price: 29, rating: 4.2, tags: ['skincare','wellness','health'], stock: 130, image: '💎' },
];

db.products = seedProducts;

// ── Seed Users ─────────────────────────────────────────────────
import bcrypt from 'bcryptjs';

const hash = bcrypt.hashSync('password123', 10);

db.users = [
  { id: 'u1', name: 'Alex Chen',    email: 'alex@demo.com',   password: hash, budget: 500,  joinedAt: Date.now() - 86400000*30 },
  { id: 'u2', name: 'Priya Sharma', email: 'priya@demo.com',  password: hash, budget: 300,  joinedAt: Date.now() - 86400000*20 },
  { id: 'u3', name: 'Jordan Lee',   email: 'jordan@demo.com', password: hash, budget: 1000, joinedAt: Date.now() - 86400000*10 },
];

// ── Seed Events ────────────────────────────────────────────────
const seedEvents = [
  // Alex: tech + books buyer
  { userId: 'u1', productId: 'p1', type: 'purchase', ts: Date.now() - 86400000*5 },
  { userId: 'u1', productId: 'p2', type: 'purchase', ts: Date.now() - 86400000*4 },
  { userId: 'u1', productId: 'p6', type: 'purchase', ts: Date.now() - 86400000*3 },
  { userId: 'u1', productId: 'p7', type: 'view',     ts: Date.now() - 86400000*2 },
  { userId: 'u1', productId: 'p3', type: 'cart',     ts: Date.now() - 86400000*1 },
  { userId: 'u1', productId: 'p8', type: 'view',     ts: Date.now() - 86400000*1 },
  // Priya: books + wellness
  { userId: 'u2', productId: 'p6', type: 'purchase', ts: Date.now() - 86400000*7 },
  { userId: 'u2', productId: 'p9', type: 'purchase', ts: Date.now() - 86400000*6 },
  { userId: 'u2', productId: 'p13', type: 'purchase', ts: Date.now() - 86400000*5 },
  { userId: 'u2', productId: 'p19', type: 'view',    ts: Date.now() - 86400000*3 },
  { userId: 'u2', productId: 'p7', type: 'view',     ts: Date.now() - 86400000*2 },
  { userId: 'u2', productId: 'p20', type: 'cart',    ts: Date.now() - 86400000*1 },
  // Jordan: premium + sports
  { userId: 'u3', productId: 'p3', type: 'purchase', ts: Date.now() - 86400000*8 },
  { userId: 'u3', productId: 'p4', type: 'purchase', ts: Date.now() - 86400000*7 },
  { userId: 'u3', productId: 'p16', type: 'purchase', ts: Date.now() - 86400000*5 },
  { userId: 'u3', productId: 'p14', type: 'view',    ts: Date.now() - 86400000*3 },
  { userId: 'u3', productId: 'p11', type: 'cart',    ts: Date.now() - 86400000*2 },
];

db.events = seedEvents;

// ── Helpers ────────────────────────────────────────────────────
export function getUserEvents(userId) {
  return db.events.filter(e => e.userId === userId);
}

export function getProductById(id) {
  return db.products.find(p => p.id === id);
}

export function getUserById(id) {
  return db.users.find(u => u.id === id);
}

export function addEvent(userId, productId, type) {
  const event = { id: uuidv4(), userId, productId, type, ts: Date.now() };
  db.events.push(event);
  return event;
}
