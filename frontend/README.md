# Recommendation Engine: Algorithm Demonstration

This project demonstrates advanced algorithms in a real-world e-commerce recommendation system. It showcases how **Dynamic Programming** and **Graph Algorithms** work together to provide personalized, budget-aware product recommendations.

## 🎯 Project Overview

The recommendation engine analyzes user behavior patterns and product interactions to suggest relevant items. It combines multiple algorithmic approaches:

- **Dynamic Programming**: LCS for user similarity, Knapsack for budget optimization
- **Graph Algorithms**: BFS clustering, PageRank for product importance
- **Hybrid Scoring**: Content-based + collaborative filtering + graph-based ranking

## 🚀 Quick Start

```bash
# Start the backend API
cd backend && npm start

# Frontend runs at http://localhost:3000
```

**Demo Credentials:**

- `alex@demo.com` / `password123` (Tech + Books, $500 budget)
- `priya@demo.com` / `password123` (Books + Wellness, $300 budget)
- `jordan@demo.com` / `password123` (Premium + Sports, $1000 budget)

## 🧠 Algorithm Deep Dive

### 1. Dynamic Programming Algorithms

#### Longest Common Subsequence (LCS)

**Purpose**: Measures behavioral similarity between users based on their interaction sequences.

**How it works:**

- Each user's behavior is encoded as a sequence: `[view] → [cart] → [purchase]`
- LCS finds the longest subsequence of common actions between two users
- Similarity score = `LCS_length / max(sequence_length_A, sequence_length_B)`

**Example:**

```
User A sequence: [p1_view, p2_cart, p6_purchase, p7_view]
User B sequence: [p1_view, p3_cart, p6_purchase, p8_view]
LCS: [p1_view, p6_purchase] (length = 2)
Similarity: 2/4 = 0.5
```

**Implementation** (`algorithms/dp.js`):

```javascript
export function lcsSimilarity(seqA, seqB) {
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

  return dp[m][n] / Math.max(m, n);
}
```

#### 0/1 Knapsack Algorithm

**Purpose**: Selects optimal products within budget constraints.

**Problem**: Given products with prices and recommendation scores, find the subset that maximizes total score without exceeding budget.

**DP Table**: `dp[i][w]` = maximum score using first `i` items with capacity `w`

**Implementation**:

```javascript
export function knapsack(items, budget) {
  const dp = Array.from({ length: n + 1 }, () => new Float32Array(W + 1));

  for (let i = 1; i <= n; i++) {
    const { price, score } = items[i - 1];
    const w = Math.floor(price);

    for (let cap = 0; cap <= W; cap++) {
      dp[i][cap] = dp[i - 1][cap];
      if (w <= cap) {
        const withItem = dp[i - 1][cap - w] + score;
        if (withItem > dp[i][cap]) dp[i][cap] = withItem;
      }
    }
  }

  // Backtrack to find selected items
  return selected.reverse();
}
```

### 2. Graph Algorithms

#### Breadth-First Search (BFS) User Clustering

**Purpose**: Finds users with similar product interests through graph traversal.

**Graph Structure**: Bipartite graph with users and products as nodes.

**Algorithm**:

1. Start from target user
2. Visit products they've interacted with
3. Find other users who interacted with same products
4. Continue up to specified depth
5. Rank similar users by shared product count

**Implementation**:

```javascript
export function bfsUserClusters(
  targetUserId,
  { userGraph, productGraph },
  depth = 2,
) {
  const visited = new Set([targetUserId]);
  const queue = [{ userId: targetUserId, distance: 0 }];
  const similarUsers = {};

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
          similarUsers[coUserId] = {
            sharedProducts: new Set(),
            distance: distance + 1,
          };
        }
        similarUsers[coUserId].sharedProducts.add(productId);
        queue.push({ userId: coUserId, distance: distance + 1 });
      }
    }
  }

  return Object.entries(similarUsers)
    .map(([userId, data]) => ({
      userId,
      ...data,
      overlap: data.sharedProducts.size,
    }))
    .sort((a, b) => b.overlap - a.overlap);
}
```

#### PageRank Algorithm

**Purpose**: Ranks products by their importance in the interaction network.

**Graph Construction**:

- Products as nodes
- Edge between products if same user interacted with both
- Edge weight = number of users who interacted with both products

**Algorithm**:

```
PR(A) = (1-d)/N + d * Σ(PR(Ti)/C(Ti)) for all Ti linking to A
```

Where:

- `d` = damping factor (0.85)
- `N` = total nodes
- `C(Ti)` = out-degree of Ti

**Implementation**:

```javascript
export function pageRank(
  events,
  products,
  { dampingFactor = 0.85, maxIter = 50 } = {},
) {
  // Build co-interaction adjacency matrix
  const adj = Array.from({ length: N }, () => new Float32Array(N));

  // Iterative PageRank computation
  let rank = new Float32Array(N).fill(1 / N);

  for (let iter = 0; iter < maxIter; iter++) {
    const newRank = new Float32Array(N).fill((1 - dampingFactor) / N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        newRank[j] += dampingFactor * rank[i] * trans[i][j];
      }
    }
    rank = newRank;
  }

  return productIds
    .map((id, i) => ({ productId: id, rank: rank[i] }))
    .sort((a, b) => b.rank - a.rank);
}
```

## 🔄 Recommendation Pipeline

The system combines all algorithms in this 8-step pipeline:

### Step 1: Graph Construction

```javascript
const graph = buildGraph(allEvents); // user↔product bipartite graph
```

### Step 2: User Clustering (BFS)

```javascript
const clusters = bfsUserClusters(userId, graph, 2);
```

### Step 3: Behavioral Similarity (LCS)

```javascript
const lcsScores = {};
for (const user of clusters) {
  const similarity = lcsSimilarity(userSeq, theirSeq);
  lcsScores[user.userId] = similarity;
}
```

### Step 4: Collaborative Filtering

```javascript
const collaborativeProductIds = collaborativeProducts(
  userId,
  graph,
  topSimilarIds,
);
```

### Step 5: Content-Based Scoring

```javascript
const contentScored = scoreProducts(allProducts, userEvents, purchasedIds);
// Uses tag overlap + product rating + recency
```

### Step 6: PageRank Boost

```javascript
const pageRankScores = pageRank(allEvents, allProducts);
```

### Step 7: Signal Merging

```javascript
const finalScore = contentScore * 0.5 + collaborativeBoost + pageRankBoost;
```

### Step 8: Budget Optimization (Knapsack)

```javascript
const budgetFiltered = knapsack(scoredItems, userBudget);
```

## 📊 Algorithm Performance

**Time Complexity:**

- LCS: O(m×n) for sequences of length m,n
- Knapsack: O(n×W) where W = budget
- BFS: O(V+E) for graph traversal
- PageRank: O(iter×N²) for N products

**Space Complexity:**

- DP tables: O(m×n) for LCS, O(n×W) for Knapsack
- Graph: O(V+E) adjacency lists
- PageRank: O(N²) adjacency matrix

## 🎨 UI Features

- **Real-time Recommendations**: See how algorithms adapt to user behavior
- **Algorithm Transparency**: View similarity scores, PageRank values, and signal breakdowns
- **Budget Optimization**: Compare "All" vs "Budget-Optimized" recommendations
- **Interactive Demo**: Login with different users to see personalized results

## 🏗️ Architecture

```
frontend/          # React SPA
├── index.html     # Main interface
└── src/          # React components (future)

backend/           # Express API
├── algorithms/   # Core algorithms
│   ├── dp.js     # LCS + Knapsack
│   └── graph.js  # BFS + PageRank
├── services/     # Recommendation logic
├── routes/       # API endpoints
└── data/         # In-memory store
```

## 🔍 Algorithm Analysis

### Strengths

- **LCS**: Captures sequential behavior patterns
- **Knapsack**: Guarantees budget optimality
- **BFS**: Efficient similar user discovery
- **PageRank**: Identifies trending/popular products

### Limitations

- **Cold Start**: New users have limited interaction history
- **Sparsity**: Real-world data is often sparse
- **Scalability**: O(N²) algorithms don't scale to millions of products

### Extensions

- **Matrix Factorization**: For collaborative filtering at scale
- **Deep Learning**: Neural embeddings for better similarity
- **Real-time Updates**: Streaming algorithms for live recommendations

## 📚 Learning Resources

- [Dynamic Programming](https://en.wikipedia.org/wiki/Dynamic_programming)
- [Longest Common Subsequence](https://en.wikipedia.org/wiki/Longest_common_subsequence)
- [Knapsack Problem](https://en.wikipedia.org/wiki/Knapsack_problem)
- [PageRank Algorithm](https://en.wikipedia.org/wiki/PageRank)
- [Graph Traversal](https://en.wikipedia.org/wiki/Graph_traversal)

This project serves as a comprehensive demonstration of how classical algorithms can be combined to solve complex real-world problems in recommendation systems.
