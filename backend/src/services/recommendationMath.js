// Pure functions (no database) so the maths is easy to read, test and explain in a viva.
// Product and user ids are plain strings here.

// How much each signal counts in the final score (they are re-normalised if a signal is unavailable).
export const WEIGHTS = { group: 0.3, co: 0.15, assoc: 0.2, content: 0.25, pop: 0.1 }

export const REASONS = {
  group: 'People like you also bought this',
  co: 'Often bought by the same buyers',
  assoc: 'Frequently bought together',
  content: 'Similar product',
  pop: 'Popular right now',
}

/* ------------------------------------------------------------------ */
/* 1. User groups                                                      */
/* Two users are linked when they bought at least `minShared` of the   */
/* same products. Linked users form one group (a connected component). */
/* byUser: Map(userId -> Set(productId))                                */
/* ------------------------------------------------------------------ */
export const buildGroups = (byUser, minShared = 1) => {
  const ids = [...byUser.keys()]
  const parent = new Map(ids.map((id) => [id, id]))

  const find = (x) => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x))) // path compression
      x = parent.get(x)
    }
    return x
  }
  const union = (a, b) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent.set(ra, rb)
  }

  // product -> buyers, so we only compare users who have something in common
  const buyersOf = new Map()
  for (const [u, set] of byUser) {
    for (const p of set) {
      if (!buyersOf.has(p)) buyersOf.set(p, [])
      buyersOf.get(p).push(u)
    }
  }

  const shared = new Map() // "userA|userB" -> number of shared products
  for (const buyers of buyersOf.values()) {
    for (let i = 0; i < buyers.length; i++) {
      for (let j = i + 1; j < buyers.length; j++) {
        const key = buyers[i] < buyers[j] ? `${buyers[i]}|${buyers[j]}` : `${buyers[j]}|${buyers[i]}`
        shared.set(key, (shared.get(key) || 0) + 1)
      }
    }
  }
  for (const [key, count] of shared) {
    if (count >= minShared) {
      const [a, b] = key.split('|')
      union(a, b)
    }
  }

  const groups = new Map()
  for (const id of ids) {
    const root = find(id)
    if (!groups.has(root)) groups.set(root, [])
    groups.get(root).push(id)
  }
  return [...groups.values()].filter((g) => g.length >= 2).sort((a, b) => b.length - a.length)
}

/* ------------------------------------------------------------------ */
/* 2. Group score: products the user's group-mates bought that the user */
/*    has not. score = (group-mates who bought it) / (group size - 1)   */
/* ------------------------------------------------------------------ */
export const groupScores = (userId, groups, byUser) => {
  const out = new Map()
  const group = groups.find((g) => g.includes(userId))
  if (!group) return { scores: out, group: null }

  const mine = byUser.get(userId) || new Set()
  const mates = group.filter((u) => u !== userId)
  const counts = new Map()
  for (const m of mates) {
    for (const p of byUser.get(m) || []) {
      if (!mine.has(p)) counts.set(p, (counts.get(p) || 0) + 1)
    }
  }
  for (const [p, n] of counts) out.set(p, n / mates.length)
  return { scores: out, group }
}

/* ------------------------------------------------------------------ */
/* 3. Bought together (item-item cosine similarity)                    */
/*    co(P, Q) = |buyers(P) ∩ buyers(Q)| / sqrt(|buyers(P)| * |buyers(Q)|) */
/* ------------------------------------------------------------------ */
export const coPurchaseScores = (byUser, productId) => {
  const buyers = []
  for (const [u, set] of byUser) if (set.has(productId)) buyers.push(u)
  if (!buyers.length) return new Map()

  const popularity = new Map()
  for (const set of byUser.values()) for (const p of set) popularity.set(p, (popularity.get(p) || 0) + 1)

  const together = new Map()
  for (const u of buyers) {
    for (const p of byUser.get(u)) if (p !== productId) together.set(p, (together.get(p) || 0) + 1)
  }

  const out = new Map()
  for (const [p, n] of together) out.set(p, n / Math.sqrt(buyers.length * popularity.get(p)))
  return out
}

/* ------------------------------------------------------------------ */
/* 4. Content similarity: category 0.5, brand 0.2, tags 0.2, price 0.1  */
/* ------------------------------------------------------------------ */
export const contentScore = (a, b) => {
  let score = 0
  if (a.category && a.category === b.category) score += 0.5
  if (a.brand && a.brand === b.brand) score += 0.2

  const ta = new Set((a.tags || []).map((t) => String(t).toLowerCase()))
  const tb = new Set((b.tags || []).map((t) => String(t).toLowerCase()))
  if (ta.size && tb.size) {
    let inter = 0
    for (const t of ta) if (tb.has(t)) inter++
    score += 0.2 * (inter / (ta.size + tb.size - inter))
  }

  const pa = a.discountPrice || a.price || 0
  const pb = b.discountPrice || b.price || 0
  if (pa && pb) score += 0.1 * (1 - Math.min(1, Math.abs(pa - pb) / Math.max(pa, pb)))

  return score
}

/* ------------------------------------------------------------------ */
/* 5. Popularity: half views (log scale), half rating                  */
/* ------------------------------------------------------------------ */
export const popularityScore = (p) =>
  0.5 * Math.min(1, Math.log10((p.views || 0) + 1) / 3) + 0.5 * ((p.rating || 0) / 5)

/* ------------------------------------------------------------------ */
/* 6. Hybrid: weighted sum of the signals                              */
/* ------------------------------------------------------------------ */
export const blend = ({ group = 0, co = 0, assoc = 0, content = 0, pop = 0 }, useGroup) => {
  const w = { ...WEIGHTS }
  if (!useGroup) w.group = 0
  const total = w.group + w.co + w.assoc + w.content + w.pop
  const parts = {
    group: (w.group * group) / total,
    co: (w.co * co) / total,
    assoc: (w.assoc * assoc) / total,
    content: (w.content * content) / total,
    pop: (w.pop * pop) / total,
  }
  const score = parts.group + parts.co + parts.assoc + parts.content + parts.pop
  const reasonKey = Object.entries(parts).sort((a, b) => b[1] - a[1])[0][0]
  return { score, parts, reasonKey }
}

/* ------------------------------------------------------------------ */
/* 7. Diversity: at most `maxPerCategory` items from one category in   */
/*    the top list, so it is not just "more of the same".              */
/* ------------------------------------------------------------------ */
export const diversify = (ranked, limit, maxPerCategory = 3) => {
  const picked = []
  const skipped = []
  const counts = new Map()
  for (const item of ranked) {
    const c = item.product.category
    if ((counts.get(c) || 0) < maxPerCategory) {
      picked.push(item)
      counts.set(c, (counts.get(c) || 0) + 1)
    } else {
      skipped.push(item)
    }
    if (picked.length === limit) return picked
  }
  return [...picked, ...skipped].slice(0, limit) // not enough variety — fill up with the best of the rest
}

/* ------------------------------------------------------------------ */
/* Put it all together (still no database): score every candidate,     */
/* sort, then diversify.                                               */
/* ------------------------------------------------------------------ */
export const rankCandidates = ({ product, candidates, byUser, baskets = [], userId, limit = 8, minSupportCount = 1 }) => {
  const pid = String(product._id)
  const uid = userId ? String(userId) : null
  const mine = (uid && byUser.get(uid)) || new Set()

  const { scores: groupMap, group } = uid
    ? groupScores(uid, buildGroups(byUser), byUser)
    : { scores: new Map(), group: null }
  const co = coPurchaseScores(byUser, pid)
  const rules = new Map(aprioriPairRules(baskets, pid, minSupportCount).map((r) => [r.product, r.confidence]))

  const ranked = []
  for (const c of candidates) {
    const id = String(c._id)
    if (id === pid || mine.has(id)) continue // not the product itself, nor something the user already bought
    const { score, parts, reasonKey } = blend(
      {
        group: groupMap.get(id) || 0,
        co: co.get(id) || 0,
        assoc: rules.get(id) || 0,
        content: contentScore(product, c),
        pop: popularityScore(c),
      },
      !!group
    )
    ranked.push({ product: c, score, parts, reasonKey })
  }
  ranked.sort((a, b) => b.score - a.score)

  return { items: diversify(ranked, limit), groupSize: group ? group.length : 0 }
}

/* ================================================================== */
/* More algorithms                                                    */
/* ================================================================== */

/* ------------------------------------------------------------------ */
/* K-means: users are described by WHICH CATEGORIES they buy from and  */
/* split into k clusters. (k is picked with the silhouette score.)     */
/* ------------------------------------------------------------------ */
const dist2 = (a, b) => {
  let s = 0
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i]
    s += d * d
  }
  return s
}

// one vector per user: share of their purchases that fall in each category
export const categoryVectors = (byUser, categoryOf) => {
  const cats = [...new Set(categoryOf.values())].sort()
  const index = new Map(cats.map((c, i) => [c, i]))
  const users = [...byUser.keys()].sort()
  const vectors = users.map((u) => {
    const v = new Array(cats.length).fill(0)
    let n = 0
    for (const p of byUser.get(u)) {
      const c = categoryOf.get(p)
      if (c !== undefined) {
        v[index.get(c)]++
        n++
      }
    }
    return n ? v.map((x) => x / n) : v
  })
  return { users, vectors, cats }
}

export const kmeans = (vectors, k, maxIter = 30) => {
  const n = vectors.length
  k = Math.max(1, Math.min(k, n))

  // farthest-first start (no randomness, so the result is the same every run)
  const centroids = [vectors[0].slice()]
  while (centroids.length < k) {
    let best = 0
    let bestDist = -1
    vectors.forEach((v, i) => {
      const d = Math.min(...centroids.map((c) => dist2(v, c)))
      if (d > bestDist) {
        bestDist = d
        best = i
      }
    })
    centroids.push(vectors[best].slice())
  }

  const assign = new Array(n).fill(0)
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false
    vectors.forEach((v, i) => {
      let b = 0
      let bd = Infinity
      centroids.forEach((c, ci) => {
        const d = dist2(v, c)
        if (d < bd) {
          bd = d
          b = ci
        }
      })
      if (assign[i] !== b) {
        assign[i] = b
        changed = true
      }
    })
    for (let ci = 0; ci < k; ci++) {
      const members = vectors.filter((_, i) => assign[i] === ci)
      if (members.length) centroids[ci] = members[0].map((_, d) => members.reduce((s, m) => s + m[d], 0) / members.length)
    }
    if (!changed && iter > 0) break
  }
  return assign
}

// how well separated the clusters are (-1 .. 1, higher is better)
export const silhouette = (vectors, assign, k) => {
  const n = vectors.length
  if (k < 2 || n <= k) return -1
  let total = 0
  for (let i = 0; i < n; i++) {
    const sums = new Array(k).fill(0)
    const counts = new Array(k).fill(0)
    for (let j = 0; j < n; j++) {
      if (i === j) continue
      sums[assign[j]] += Math.sqrt(dist2(vectors[i], vectors[j]))
      counts[assign[j]]++
    }
    const own = assign[i]
    if (!counts[own]) continue // a cluster of one user adds nothing
    const a = sums[own] / counts[own]
    let b = Infinity
    for (let c = 0; c < k; c++) if (c !== own && counts[c]) b = Math.min(b, sums[c] / counts[c])
    if (b === Infinity) continue
    total += (b - a) / Math.max(a, b, 1e-9)
  }
  return total / n
}

// Try k = 2..maxK. Take the SMALLEST k whose silhouette is within 15% of the best one:
// fewer, bigger groups are easier to explain unless more clusters are clearly better.
export const chooseClusters = (vectors, maxK = 6) => {
  const n = vectors.length
  if (n < 3) return { k: 1, assign: new Array(n).fill(0) }

  const tries = []
  for (let k = 2; k <= Math.min(maxK, n - 1); k++) {
    const assign = kmeans(vectors, k)
    tries.push({ k, assign, score: silhouette(vectors, assign, k) })
  }
  const best = Math.max(...tries.map((t) => t.score))
  return tries.find((t) => t.score >= (best > 0 ? best * 0.85 : best)) || tries[0]
}

export const clustersFromAssignment = (users, assign) => {
  const out = new Map()
  users.forEach((u, i) => {
    if (!out.has(assign[i])) out.set(assign[i], [])
    out.get(assign[i]).push(u)
  })
  return [...out.values()]
}

/* ------------------------------------------------------------------ */
/* User-based k-nearest-neighbours: find the k most similar buyers     */
/* (Jaccard similarity of what they bought), recommend what they bought */
/* ------------------------------------------------------------------ */
export const userKnnScores = (userId, byUser, k = 3) => {
  const mine = byUser.get(userId)
  if (!mine) return { scores: new Map(), neighbours: [] }

  const sims = []
  for (const [u, set] of byUser) {
    if (u === userId) continue
    let inter = 0
    for (const p of set) if (mine.has(p)) inter++
    if (inter) sims.push({ user: u, sim: inter / (mine.size + set.size - inter) })
  }
  sims.sort((a, b) => b.sim - a.sim)
  const neighbours = sims.slice(0, k)
  const simSum = neighbours.reduce((s, n) => s + n.sim, 0)

  const totals = new Map()
  for (const n of neighbours) {
    for (const p of byUser.get(n.user)) if (!mine.has(p)) totals.set(p, (totals.get(p) || 0) + n.sim)
  }
  const scores = new Map()
  for (const [p, t] of totals) scores.set(p, t / simSum)
  return { scores, neighbours }
}

/* ------------------------------------------------------------------ */
/* Apriori association rules  "customers who buy A also buy B"        */
/* baskets: one list of product ids per order.                         */
/*   support(A,B)    = orders with A and B / all orders                */
/*   confidence(A→B) = orders with A and B / orders with A             */
/*   lift(A→B)       = confidence / (orders with B / all orders)       */
/* ------------------------------------------------------------------ */
export const aprioriPairRules = (baskets, productId, minSupportCount = 1) => {
  const N = baskets.length
  if (!N) return []

  // level 1: frequent single products
  const count1 = new Map()
  for (const b of baskets) for (const p of new Set(b)) count1.set(p, (count1.get(p) || 0) + 1)
  if ((count1.get(productId) || 0) < minSupportCount) return []
  const frequent = new Set([...count1].filter(([, c]) => c >= minSupportCount).map(([p]) => p))

  // level 2: pairs (productId, B) built only from frequent products
  const count2 = new Map()
  for (const b of baskets) {
    const set = new Set(b)
    if (!set.has(productId)) continue
    for (const p of set) if (p !== productId && frequent.has(p)) count2.set(p, (count2.get(p) || 0) + 1)
  }

  const rules = []
  for (const [p, c] of count2) {
    if (c < minSupportCount) continue
    const confidence = c / count1.get(productId)
    rules.push({ product: p, support: c / N, confidence, lift: confidence / (count1.get(p) / N), count: c })
  }
  return rules.sort((a, b) => b.confidence - a.confidence || b.lift - a.lift)
}

/* ------------------------------------------------------------------ */
/* TF-IDF text similarity: how much do the WORDS of two products       */
/* overlap (name counts triple, then brand, category, tags, text)?     */
/* ------------------------------------------------------------------ */
const STOP = new Set(['the', 'and', 'for', 'with', 'from', 'this', 'that', 'your', 'you', 'our', 'are', 'its', 'pack'])
export const tokenize = (text) =>
  String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !STOP.has(t))

const docTokens = (p) => [
  ...tokenize(p.name), ...tokenize(p.name), ...tokenize(p.name),
  ...tokenize(p.brand),
  ...tokenize(p.category),
  ...(p.tags || []).flatMap(tokenize),
  ...tokenize(p.description),
]

export const tfidfScores = (product, candidates) => {
  const docs = [product, ...candidates].map(docTokens)
  const N = docs.length
  const df = new Map()
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) || 0) + 1)

  const vectorOf = (tokens) => {
    const tf = new Map()
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1)
    const v = new Map()
    let norm = 0
    for (const [t, c] of tf) {
      const w = (1 + Math.log(c)) * (Math.log((1 + N) / (1 + df.get(t))) + 1)
      v.set(t, w)
      norm += w * w
    }
    return { v, norm: Math.sqrt(norm) }
  }

  const base = vectorOf(docs[0])
  const out = new Map()
  candidates.forEach((c, i) => {
    const x = vectorOf(docs[i + 1])
    let dot = 0
    for (const [t, w] of base.v) if (x.v.has(t)) dot += w * x.v.get(t)
    out.set(String(c._id), base.norm && x.norm ? dot / (base.norm * x.norm) : 0)
  })
  return out
}

/* ------------------------------------------------------------------ */
/* Trending: recent orders count more (half-life 7 days) + a bit of     */
/* views. events: [{ product, at }]                                    */
/* ------------------------------------------------------------------ */
export const trendingScores = (events, products, now = Date.now(), halfLifeDays = 7) => {
  const weight = new Map()
  for (const e of events) {
    const ageDays = Math.max(0, (now - new Date(e.at).getTime()) / 86_400_000)
    weight.set(e.product, (weight.get(e.product) || 0) + Math.pow(0.5, ageDays / halfLifeDays))
  }
  const max = Math.max(1e-9, ...weight.values())

  const out = new Map()
  for (const p of products) {
    const buys = (weight.get(String(p._id)) || 0) / max
    const views = Math.min(1, Math.log10((p.views || 0) + 1) / 3)
    out.set(String(p._id), 0.8 * buys + 0.2 * views)
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Session based: what the user looked at recently (newest first)      */
/* counts most; each earlier view counts 0.7 times the one after it.   */
/* ------------------------------------------------------------------ */
export const sessionScores = (viewed, candidates, decay = 0.7) => {
  const out = new Map()
  if (!viewed.length) return out
  const total = viewed.reduce((s, _, i) => s + Math.pow(decay, i), 0)
  for (const c of candidates) {
    let s = 0
    viewed.forEach((v, i) => {
      s += Math.pow(decay, i) * contentScore(v, c)
    })
    out.set(String(c._id), s / total)
  }
  return out
}