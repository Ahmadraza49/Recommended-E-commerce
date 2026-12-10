// Every algorithm behind one function, still with no database — so it can be tested and compared.
//
// ctx = { product, candidates, byUser, baskets, events, userId, viewed, now }
//   product     the product page being viewed
//   candidates  every active product (the product itself may be inside, it is skipped)
//   byUser      Map(userId -> Set(productId))     what each buyer purchased
//   baskets     [[productId, ...], ...]           one list per order
//   events      [{ product, at }, ...]            every purchased item with its date
//   userId      the buyer (null for a guest)
//   viewed      product documents the buyer looked at recently, newest first
//   minSupportCount  (optional) a rule must appear in at least this many orders; default 1
import {
  REASONS, buildGroups, groupScores, coPurchaseScores, contentScore, popularityScore,
  rankCandidates, categoryVectors, chooseClusters, clustersFromAssignment, userKnnScores,
  aprioriPairRules, tfidfScores, trendingScores, sessionScores,
} from './recommendationMath.js'

export const ALGORITHMS = [
  {
    key: 'hybrid',
    title: 'Hybrid (what the website uses)',
    blurb: 'Blends five signals and keeps variety: at most 3 products from one category.',
    formula: 'score = 0.30·user group + 0.15·item-based + 0.20·association rules + 0.25·content + 0.10·popular',
    needsUser: false,
  },
  {
    key: 'group',
    title: 'User groups',
    blurb: 'Buyers who share at least one purchased product form a group. Suggests what the others in your group bought.',
    formula: 'score = group-mates who bought it ÷ (group size − 1)',
    needsUser: true,
  },
  {
    key: 'kmeans',
    title: 'K-means clusters',
    blurb: 'Describes every buyer by the categories they buy from and splits them into k clusters (k chosen by silhouette score).',
    formula: 'score = cluster-mates who bought it ÷ (cluster size − 1)',
    needsUser: true,
  },
  {
    key: 'userknn',
    title: 'Similar buyers (k-NN)',
    blurb: 'Finds the 3 buyers most similar to you (Jaccard similarity of purchases) and suggests what they bought.',
    formula: 'score = Σ similarity of neighbours who bought it ÷ Σ similarity',
    needsUser: true,
  },
  {
    key: 'itemcf',
    title: 'Bought together (item-item)',
    blurb: 'Looks at the buyers of this product and which other products those same buyers took.',
    formula: 'cosine = |buyers of both| ÷ √(|buyers of A| × |buyers of B|)',
    needsUser: false,
  },
  {
    key: 'apriori',
    title: 'Apriori association rules',
    blurb: '"Orders that contain this product also contain…" — rules with support, confidence and lift.',
    formula: 'confidence = orders with A and B ÷ orders with A;  lift = confidence ÷ P(B)',
    needsUser: false,
  },
  {
    key: 'content',
    title: 'Text similarity (TF-IDF)',
    blurb: 'Compares the words in name, brand, category, tags and description; rare words count more.',
    formula: 'cosine similarity of TF-IDF vectors',
    needsUser: false,
  },
  {
    key: 'trending',
    title: 'Trending',
    blurb: 'Recent orders count more than old ones (half-life 7 days), plus a little weight for views.',
    formula: 'score = 0.8 · Σ 0.5^(age/7 days) + 0.2 · views',
    needsUser: false,
  },
  {
    key: 'session',
    title: 'Because you viewed…',
    blurb: 'Products similar to what you looked at recently; the latest views count most.',
    formula: 'score = Σ 0.7^i · similarity(viewed item i, product) ÷ Σ 0.7^i',
    needsUser: true,
  },
]

const pct = (x) => `${Math.round(x * 100)}%`

// score map -> sorted list, without the product itself and without things the buyer already bought
const toItems = (scores, ctx, limit, why) => {
  const mine = (ctx.userId && ctx.byUser.get(String(ctx.userId))) || new Set()
  const self = String(ctx.product._id)
  return ctx.candidates
    .filter((c) => String(c._id) !== self && !mine.has(String(c._id)) && (scores.get(String(c._id)) || 0) > 0)
    .map((c) => ({ product: c, score: scores.get(String(c._id)), why: why(c, scores.get(String(c._id))) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export const runAlgorithm = (key, ctx, limit = 8) => {
  const uid = ctx.userId ? String(ctx.userId) : null
  const pid = String(ctx.product._id)
  const algo = ALGORITHMS.find((a) => a.key === key)
  if (!algo) throw new Error('Unknown algorithm')
  if (algo.needsUser && !uid) return { items: [], note: 'Needs a logged-in buyer with some purchases.' }

  if (key === 'hybrid') {
    const { items, groupSize } = rankCandidates({
      product: ctx.product, candidates: ctx.candidates, byUser: ctx.byUser, baskets: ctx.baskets,
      userId: uid, limit, minSupportCount: ctx.minSupportCount || 1,
    })
    return {
      items: items.map((i) => ({
        product: i.product,
        score: i.score,
        why: i.reasonKey === 'group' && groupSize ? `${REASONS.group} (group of ${groupSize})` : REASONS[i.reasonKey],
        reasonKey: i.reasonKey,
        parts: i.parts,
      })),
    }
  }

  if (key === 'group') {
    const { scores, group } = groupScores(uid, buildGroups(ctx.byUser), ctx.byUser)
    if (!group) return { items: [], note: 'This buyer is not in any group yet.' }
    return {
      items: toItems(scores, ctx, limit, (c, s) => `${pct(s)} of your group (${group.length} users) bought this`),
      meta: `group of ${group.length} users`,
    }
  }

  if (key === 'kmeans') {
    const categoryOf = new Map(ctx.candidates.map((c) => [String(c._id), c.category]))
    const { users, vectors } = categoryVectors(ctx.byUser, categoryOf)
    if (users.length < 3) return { items: [], note: 'Needs at least 3 buyers to form clusters.' }
    const { k, assign } = chooseClusters(vectors)
    const clusters = clustersFromAssignment(users, assign)
    const { scores, group } = groupScores(uid, clusters, ctx.byUser)
    if (!group || group.length < 2) return { items: [], note: 'This buyer is alone in their cluster.' }
    return {
      items: toItems(scores, ctx, limit, (c, s) => `${pct(s)} of your cluster (${group.length} users) bought this`),
      meta: `k = ${k} clusters · yours has ${group.length} users`,
    }
  }

  if (key === 'userknn') {
    const { scores, neighbours } = userKnnScores(uid, ctx.byUser, 3)
    if (!neighbours.length) return { items: [], note: 'No buyer with a similar purchase history yet.' }
    return {
      items: toItems(scores, ctx, limit, (c, s) => `bought by buyers like you (match ${s.toFixed(2)})`),
      meta: `${neighbours.length} nearest buyers · similarity ${neighbours.map((n) => n.sim.toFixed(2)).join(', ')}`,
    }
  }

  if (key === 'itemcf') {
    const scores = coPurchaseScores(ctx.byUser, pid)
    if (!scores.size) return { items: [], note: 'Nobody has bought this product yet.' }
    return { items: toItems(scores, ctx, limit, (c, s) => `cosine similarity ${s.toFixed(2)} with this product`) }
  }

  if (key === 'apriori') {
    const rules = aprioriPairRules(ctx.baskets, pid, ctx.minSupportCount || 1)
    if (!rules.length) return { items: [], note: 'No order contains this product together with another one yet.' }
    const byProduct = new Map(rules.map((r) => [r.product, r]))
    const scores = new Map(rules.map((r) => [r.product, r.confidence]))
    return {
      items: toItems(scores, ctx, limit, (c) => {
        const r = byProduct.get(String(c._id))
        return `confidence ${pct(r.confidence)} · support ${pct(r.support)} · lift ${r.lift.toFixed(1)}`
      }),
      meta: `${ctx.baskets.length} orders analysed`,
    }
  }

  if (key === 'content') {
    const others = ctx.candidates.filter((c) => String(c._id) !== pid)
    const scores = tfidfScores(ctx.product, others)
    return { items: toItems(scores, ctx, limit, (c, s) => `text similarity ${s.toFixed(2)}`) }
  }

  if (key === 'trending') {
    const scores = trendingScores(ctx.events, ctx.candidates, ctx.now || Date.now())
    return { items: toItems(scores, ctx, limit, (c, s) => `trend score ${s.toFixed(2)} (recent orders + views)`) }
  }

  if (key === 'session') {
    const viewed = (ctx.viewed || []).filter((v) => String(v._id) !== pid).slice(0, 5)
    if (!viewed.length) return { items: [], note: 'This buyer has not viewed any other products yet.' }
    const scores = sessionScores(viewed, ctx.candidates.filter((c) => String(c._id) !== pid))
    return {
      items: toItems(scores, ctx, limit, (c, s) => `similar to what you viewed (${s.toFixed(2)})`),
      meta: `based on: ${viewed.map((v) => v.name).join(' · ')}`,
    }
  }

  return { items: [] }
}

export const runAll = (ctx, limit = 5) =>
  ALGORITHMS.map((a) => ({ ...a, ...runAlgorithm(a.key, ctx, limit) }))

// kept so the old name still works
export { contentScore, popularityScore }