/**
 * Recommendation Service
 * Orchestrates DP (LCS + Knapsack) and Graph (BFS + PageRank)
 * algorithms to produce a ranked, budget-aware recommendation list.
 */

import { db, getUserEvents } from '../data/store.js';
import { lcsSimilarity, knapsack, scoreProducts } from '../algorithms/dp.js';
import { buildGraph, bfsUserClusters, pageRank, collaborativeProducts } from '../algorithms/graph.js';

/**
 * Generate recommendations for a user.
 *
 * Pipeline:
 * 1. Build interaction graph from all events.
 * 2. BFS → find similar users.
 * 3. LCS → rank similar users by behavioural similarity.
 * 4. Collaborative signal → products from top similar users.
 * 5. Content signal → score all unseen products via tag overlap + rating.
 * 6. PageRank → boost products that are highly connected in graph.
 * 7. Merge signals into final score.
 * 8. Knapsack → filter to budget-optimal subset.
 *
 * @param {string} userId
 * @param {object} opts
 * @returns {object} full recommendation payload with algorithm metadata
 */
export async function getRecommendations(userId, opts = {}) {
  const { budgetOverride, limit = 12 } = opts;

  const user = db.users.find(u => u.id === userId);
  if (!user) throw new Error('User not found');

  const budget = budgetOverride ?? user.budget;
  const allEvents = db.events;
  const allProducts = db.products;
  const userEvents = getUserEvents(userId);

  // ── Step 1: Build graph ──────────────────────────────────────
  const graph = buildGraph(allEvents);

  // ── Step 2: BFS clustering ───────────────────────────────────
  const clusters = bfsUserClusters(userId, graph, 2);
  const similarUserIds = clusters.map(c => c.userId);

  // ── Step 3: LCS similarity scores ───────────────────────────
  const userSeq = userEvents
    .sort((a, b) => b.ts - a.ts)
    .map(e => e.productId);

  const lcsScores = {};
  for (const { userId: uid, sharedProducts } of clusters) {
    const theirEvents = getUserEvents(uid);
    const theirSeq = theirEvents.sort((a, b) => b.ts - a.ts).map(e => e.productId);
    lcsScores[uid] = {
      similarity: lcsSimilarity(userSeq, theirSeq),
      sharedProducts
    };
  }

  // Sort similar users by LCS similarity
  const rankedSimilarUsers = clusters
    .map(c => ({ ...c, lcsSimilarity: lcsScores[c.userId]?.similarity ?? 0 }))
    .sort((a, b) => b.lcsSimilarity - a.lcsSimilarity)
    .slice(0, 5);

  // ── Step 4: Collaborative signal ────────────────────────────
  const topSimilarIds = rankedSimilarUsers.map(u => u.userId);
  const collaborativeProductIds = collaborativeProducts(userId, graph, topSimilarIds);

  // ── Step 5: Content-based scoring (DP) ──────────────────────
  const purchasedIds = new Set(
    userEvents.filter(e => e.type === 'purchase').map(e => e.productId)
  );

  const contentScored = scoreProducts(allProducts, userEvents, purchasedIds);

  // ── Step 6: PageRank boost ───────────────────────────────────
  const pageRankScores = pageRank(allEvents, allProducts);
  const prMap = {};
  for (const { productId, rank } of pageRankScores) prMap[productId] = rank;

  // Normalise PageRank (0-1)
  const prMax = Math.max(...Object.values(prMap)) || 1;

  // ── Step 7: Merge signals ────────────────────────────────────
  const collaborativeSet = new Set(collaborativeProductIds.slice(0, 10));

  const merged = contentScored.map(item => {
    const collaborativeBoost = collaborativeSet.has(item.id)
      ? (collaborativeProductIds.indexOf(item.id) < 3 ? 0.3 : 0.15)
      : 0;

    const prBoost = ((prMap[item.id] ?? 0) / prMax) * 0.2;

    const finalScore = Math.min(item.score * 0.5 + collaborativeBoost + prBoost, 1);

    return {
      ...item,
      finalScore: parseFloat(finalScore.toFixed(4)),
      signals: {
        contentScore: item.score,
        collaborativeBoost: parseFloat(collaborativeBoost.toFixed(4)),
        pageRankBoost: parseFloat(prBoost.toFixed(4))
      }
    };
  }).sort((a, b) => b.finalScore - a.finalScore);

  // ── Step 8: Knapsack budget filter ──────────────────────────
  const knapsackItems = merged.slice(0, 30).map(m => ({
    id: m.id,
    price: m.product.price,
    score: m.finalScore,
    product: m.product,
    signals: m.signals
  }));

  const budgetFiltered = knapsack(knapsackItems, budget);

  // Top N regardless of budget (for "All" tab)
  const topAll = merged.slice(0, limit);

  // ── Metadata for UI ──────────────────────────────────────────
  return {
    userId,
    budget,
    recommendations: {
      budgetOptimized: budgetFiltered.map(formatItem),
      all: topAll.map(i => formatItem({ ...i, signals: i.signals }))
    },
    algorithmMeta: {
      similarUsers: rankedSimilarUsers.map(u => ({
        userId: u.userId,
        name: db.users.find(x => x.id === u.userId)?.name ?? u.userId,
        lcsSimilarity: parseFloat(u.lcsSimilarity.toFixed(3)),
        sharedProducts: u.sharedProducts,
        overlap: u.overlap
      })),
      pageRankTop5: pageRankScores.slice(0, 5).map(({ productId, rank }) => ({
        productId,
        name: allProducts.find(p => p.id === productId)?.name ?? productId,
        rank: parseFloat(rank.toFixed(5))
      })),
      totalEventsAnalysed: allEvents.length,
      graphNodes: Object.keys(graph.userGraph).length + Object.keys(graph.productGraph).length,
      graphEdges: allEvents.length
    }
  };
}

function formatItem(item) {
  return {
    id: item.id,
    finalScore: item.finalScore ?? item.score,
    price: item.price,
    signals: item.signals,
    product: item.product
  };
}
