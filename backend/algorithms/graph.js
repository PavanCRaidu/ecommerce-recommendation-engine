/**
 * GRAPH ALGORITHMS
 * ─────────────────────────────────────────────────────────────
 * 1. Build a user-product bipartite graph from events.
 * 2. BFS-based user clustering — find users "close" to a target.
 * 3. PageRank — rank products by importance in the interaction graph.
 */

/**
 * Build adjacency structure from raw events.
 *
 * userGraph[userId] = Set of productIds interacted with
 * productGraph[productId] = Set of userIds who interacted
 *
 * @param {object[]} events
 * @returns {{ userGraph, productGraph }}
 */
export function buildGraph(events) {
  const userGraph = {};      // userId → Set<productId>
  const productGraph = {};   // productId → Set<userId>

  for (const ev of events) {
    if (!userGraph[ev.userId]) userGraph[ev.userId] = new Set();
    if (!productGraph[ev.productId]) productGraph[ev.productId] = new Set();

    userGraph[ev.userId].add(ev.productId);
    productGraph[ev.productId].add(ev.userId);
  }

  return { userGraph, productGraph };
}

/**
 * BFS user clustering.
 *
 * Starting from `targetUserId`, traverse the bipartite graph:
 *   user → products they interacted with → other users who
 *   interacted with the same products → repeat up to `depth` hops.
 *
 * Returns similar users sorted by shared-product overlap count.
 *
 * @param {string} targetUserId
 * @param {{ userGraph, productGraph }} graph
 * @param {number} depth  BFS depth (1 = direct neighbours)
 * @returns {{ userId: string, sharedProducts: string[], distance: number }[]}
 */
export function bfsUserClusters(targetUserId, { userGraph, productGraph }, depth = 2) {
  if (!userGraph[targetUserId]) return [];

  const visited = new Set([targetUserId]);   // visited users
  const queue = [{ userId: targetUserId, distance: 0 }];
  const similarUsers = {};    // userId → { sharedProducts: Set, distance }

  while (queue.length > 0) {
    const { userId, distance } = queue.shift();
    if (distance >= depth) continue;

    const products = userGraph[userId] ?? new Set();

    for (const productId of products) {
      const coUsers = productGraph[productId] ?? new Set();

      for (const coUserId of coUsers) {
        if (visited.has(coUserId)) continue;
        visited.add(coUserId);

        if (!similarUsers[coUserId]) {
          similarUsers[coUserId] = { sharedProducts: new Set(), distance: distance + 1 };
        }
        similarUsers[coUserId].sharedProducts.add(productId);

        queue.push({ userId: coUserId, distance: distance + 1 });
      }
    }
  }

  return Object.entries(similarUsers)
    .map(([userId, { sharedProducts, distance }]) => ({
      userId,
      sharedProducts: [...sharedProducts],
      distance,
      overlap: sharedProducts.size
    }))
    .sort((a, b) => b.overlap - a.overlap || a.distance - b.distance);
}

/**
 * PageRank on the product interaction graph.
 *
 * Products are nodes. Two products are connected if the same user
 * interacted with both (co-interaction edge). Edge weight = number
 * of users who interacted with both.
 *
 * Runs standard iterative PageRank until convergence or maxIter.
 *
 * @param {object[]} events
 * @param {object[]} products
 * @param {object} opts
 * @returns {{ productId: string, rank: number }[]}  sorted desc
 */
export function pageRank(events, products, { dampingFactor = 0.85, maxIter = 50, tol = 1e-6 } = {}) {
  const productIds = products.map(p => p.id);
  const N = productIds.length;
  if (N === 0) return [];

  const idx = {};
  productIds.forEach((id, i) => { idx[id] = i; });

  // Build co-interaction adjacency matrix (weighted)
  // adj[i][j] = number of users who interacted with both i and j
  const adj = Array.from({ length: N }, () => new Float32Array(N));

  // Group events by user
  const byUser = {};
  for (const ev of events) {
    if (!byUser[ev.userId]) byUser[ev.userId] = new Set();
    if (idx[ev.productId] !== undefined) byUser[ev.userId].add(ev.productId);
  }

  for (const userProducts of Object.values(byUser)) {
    const arr = [...userProducts];
    for (let a = 0; a < arr.length; a++) {
      for (let b = a + 1; b < arr.length; b++) {
        const i = idx[arr[a]], j = idx[arr[b]];
        if (i !== undefined && j !== undefined) {
          adj[i][j] += 1;
          adj[j][i] += 1;
        }
      }
    }
  }

  // Row-normalise adjacency into transition matrix
  const trans = adj.map(row => {
    const sum = row.reduce((s, v) => s + v, 0);
    return sum === 0 ? new Float32Array(N) : row.map(v => v / sum);
  });

  // Iterative PageRank
  let rank = new Float32Array(N).fill(1 / N);

  for (let iter = 0; iter < maxIter; iter++) {
    const newRank = new Float32Array(N).fill((1 - dampingFactor) / N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        newRank[j] += dampingFactor * rank[i] * trans[i][j];
      }
    }

    // Check convergence
    let delta = 0;
    for (let i = 0; i < N; i++) delta += Math.abs(newRank[i] - rank[i]);
    rank = newRank;
    if (delta < tol) break;
  }

  return productIds
    .map((productId, i) => ({ productId, rank: rank[i] }))
    .sort((a, b) => b.rank - a.rank);
}

/**
 * Collaborative recommendations:
 * Find products interacted with by similar users but NOT yet by target user.
 *
 * @param {string} targetUserId
 * @param {{ userGraph, productGraph }} graph
 * @param {string[]} similarUserIds
 * @returns {string[]} recommended productIds (ordered by frequency)
 */
export function collaborativeProducts(targetUserId, { userGraph }, similarUserIds) {
  const seen = userGraph[targetUserId] ?? new Set();
  const freq = {};

  for (const uid of similarUserIds) {
    const products = userGraph[uid] ?? new Set();
    for (const pid of products) {
      if (!seen.has(pid)) {
        freq[pid] = (freq[pid] ?? 0) + 1;
      }
    }
  }

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .map(([pid]) => pid);
}
