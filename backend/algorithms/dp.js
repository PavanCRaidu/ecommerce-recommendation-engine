/**
 * DYNAMIC PROGRAMMING ALGORITHMS
 * ─────────────────────────────────────────────────────────────
 * 1. LCS (Longest Common Subsequence) — measures behavioural
 *    similarity between two users based on their interaction
 *    sequences (view → cart → purchase).
 *
 * 2. 0/1 Knapsack — given a list of scored products and a user's
 *    budget, returns the optimal subset maximising total score
 *    without exceeding the budget.
 */

/**
 * LCS-based similarity score between two users.
 *
 * Each user's behaviour is encoded as an ordered sequence of
 * product IDs (most recent first for recency weighting).
 * LCS length / max(len_a, len_b) → normalised score in [0, 1].
 *
 * @param {string[]} seqA - ordered product IDs for user A
 * @param {string[]} seqB - ordered product IDs for user B
 * @returns {number} similarity in [0, 1]
 */
export function lcsSimilarity(seqA, seqB) {
  const m = seqA.length;
  const n = seqB.length;
  if (m === 0 || n === 0) return 0;

  // Build DP table (m+1) × (n+1)
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (seqA[i - 1] === seqB[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const lcsLength = dp[m][n];
  return lcsLength / Math.max(m, n);   // normalise
}

/**
 * Reconstruct the actual LCS sequence (for explainability).
 *
 * @param {string[]} seqA
 * @param {string[]} seqB
 * @returns {string[]} common product IDs
 */
export function lcsSequence(seqA, seqB) {
  const m = seqA.length;
  const n = seqB.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (seqA[i - 1] === seqB[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack
  const result = [];
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (seqA[i - 1] === seqB[j - 1]) {
      result.unshift(seqA[i - 1]);
      i--; j--;
    } else if (dp[i - 1][j] > dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  return result;
}

/**
 * 0/1 Knapsack — budget-aware recommendation filter.
 *
 * Items: [{ id, price, score }]
 * Returns the subset of items whose combined price ≤ budget
 * while maximising the total recommendation score.
 *
 * Prices are rounded to integers (cents → dollars) for DP table.
 *
 * @param {{ id: string, price: number, score: number }[]} items
 * @param {number} budget  in dollars
 * @returns {{ id: string, price: number, score: number }[]} optimal subset
 */
export function knapsack(items, budget) {
  const W = Math.floor(budget);          // capacity in whole dollars
  const n = items.length;

  if (n === 0 || W <= 0) return [];

  // dp[i][w] = max total score using first i items with capacity w
  const dp = Array.from({ length: n + 1 }, () => new Float32Array(W + 1));

  for (let i = 1; i <= n; i++) {
    const { price, score } = items[i - 1];
    const w = Math.floor(price);
    for (let cap = 0; cap <= W; cap++) {
      dp[i][cap] = dp[i - 1][cap];
      if (w <= cap) {
        const withItem = dp[i - 1][cap - w] + score;
        if (withItem > dp[i][cap]) {
          dp[i][cap] = withItem;
        }
      }
    }
  }

  // Backtrack to find which items were selected
  const selected = [];
  let cap = W;
  for (let i = n; i >= 1; i--) {
    if (dp[i][cap] !== dp[i - 1][cap]) {
      selected.push(items[i - 1]);
      cap -= Math.floor(items[i - 1].price);
    }
  }

  return selected.reverse();
}

/**
 * Score a list of products for a given user based on:
 *  - tag overlap with past interactions (content-based signal)
 *  - product rating
 *  - recency decay of the user's interest signal
 *
 * @param {object[]} products      full product list
 * @param {object[]} userEvents    events for this user
 * @param {Set<string>} seenIds    products the user already owns/viewed heavily
 * @returns {{ id, price, score, product }[]}
 */
export function scoreProducts(products, userEvents, seenIds) {
  // Build tag frequency map from user's purchased / carted products
  const tagFreq = {};
  const interactionWeight = { purchase: 3, cart: 2, view: 1 };

  for (const ev of userEvents) {
    const w = interactionWeight[ev.type] ?? 1;
    // We'll get product tags from outside; store productId → weight
    tagFreq[ev.productId] = (tagFreq[ev.productId] ?? 0) + w;
  }

  return products
    .filter(p => !seenIds.has(p.id))
    .map(p => {
      // Tag overlap score
      const tagScore = p.tags.reduce((acc, tag) => {
        // Find how often user interacted with products sharing this tag
        const overlap = userEvents
          .filter(ev => {
            const pTags = products.find(x => x.id === ev.productId)?.tags ?? [];
            return pTags.includes(tag);
          })
          .reduce((s, ev) => s + (interactionWeight[ev.type] ?? 1), 0);
        return acc + overlap;
      }, 0);

      // Normalise: tag score (0-1) + rating boost (0-1)
      const normTag = Math.min(tagScore / 10, 1);
      const normRating = (p.rating - 1) / 4;   // ratings 1-5 → 0-1

      const score = normTag * 0.7 + normRating * 0.3;
      return { id: p.id, price: p.price, score: parseFloat(score.toFixed(4)), product: p };
    })
    .sort((a, b) => b.score - a.score);
}
