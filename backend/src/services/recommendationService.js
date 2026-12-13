import Order from '../models/Order.js'
import Product from '../models/Product.js'
import Store from '../models/Store.js'
import User from '../models/User.js'
import { WEIGHTS, buildGroups } from './recommendationMath.js'
import { ALGORITHMS, runAlgorithm, runAll } from './recommendationAlgorithms.js'

/* Who bought what — rebuilt from the orders, cached for 30 seconds. */
let cache = { at: 0, data: null }

const loadPurchases = async () => {
  if (cache.data && Date.now() - cache.at < 30_000) return cache.data

  const orders = await Order.find({ status: { $ne: 'cancelled' } }).select('user items.product createdAt').lean()
  const byUser = new Map()
  const baskets = []
  const events = []
  for (const o of orders) {
    const u = String(o.user)
    if (!byUser.has(u)) byUser.set(u, new Set())
    const basket = []
    for (const item of o.items) {
      const p = String(item.product)
      byUser.get(u).add(p)
      basket.push(p)
      events.push({ product: p, at: o.createdAt })
    }
    baskets.push(basket)
  }

  cache = { at: Date.now(), data: { byUser, baskets, events } }
  return cache.data
}

const PRODUCT_FIELDS = 'name slug images price discountPrice category brand tags rating views store description'

// everything an algorithm needs, loaded once per request
const loadContext = async ({ productId, userId }) => {
  const [purchases, catalog, user] = await Promise.all([
    loadPurchases(),
    Product.find({ status: 'active' }).select(PRODUCT_FIELDS).limit(600).lean(),
    userId ? User.findById(userId).select('recentlyViewed').lean() : null,
  ])

  const byId = new Map(catalog.map((p) => [String(p._id), p]))
  const product = byId.get(String(productId)) || (await Product.findById(productId).select(PRODUCT_FIELDS).lean())
  if (!product) return null

  // newest view first (that is how recentlyViewed is stored)
  const viewed = (user?.recentlyViewed || []).map((id) => byId.get(String(id))).filter(Boolean)

  return { product, candidates: catalog, ...purchases, userId: userId ? String(userId) : null, viewed, now: Date.now() }
}

// add the store name to each product and drop the long description before sending to the browser
const finish = async (items) => {
  const storeIds = [...new Set(items.map((i) => String(i.product.store)))]
  const stores = storeIds.length ? await Store.find({ _id: { $in: storeIds } }).select('name slug').lean() : []
  const storeMap = new Map(stores.map((s) => [String(s._id), s]))

  return items.map((i) => {
    const { description, ...product } = i.product
    return {
      ...i,
      product: { ...product, store: storeMap.get(String(product.store)) || null },
      score: Number(Number(i.score).toFixed(3)),
      parts: i.parts ? Object.fromEntries(Object.entries(i.parts).map(([k, v]) => [k, Number(v.toFixed(3))])) : undefined,
    }
  })
}

/* Suggestions for one product page, using one algorithm (default: the hybrid). */
export const getRecommendations = async ({ productId, userId, limit = 8, algo = 'hybrid', minSupportCount = 1 }) => {
  const ctx = await loadContext({ productId, userId })
  if (!ctx) return null
  ctx.minSupportCount = minSupportCount

  const info = ALGORITHMS.find((a) => a.key === algo) || ALGORITHMS[0]
  const result = runAlgorithm(info.key, ctx, limit)
  const items = (await finish(result.items)).map((i) => ({ ...i, reason: i.why, reasonKey: i.reasonKey || info.key }))

  return { algorithm: { key: info.key, title: info.title, blurb: info.blurb, formula: info.formula }, note: result.note || '', meta: result.meta || '', items }
}

/* The same product and buyer through every algorithm — for the admin "Algorithm lab". */
export const compareAlgorithms = async ({ productId, userId, limit = 5 }) => {
  const ctx = await loadContext({ productId, userId })
  if (!ctx) return null

  const results = runAll(ctx, limit)
  const all = await finish(results.flatMap((r) => r.items))
  let cursor = 0
  return results.map((r) => {
    const items = all.slice(cursor, cursor + r.items.length).map((i) => ({ ...i, reason: i.why }))
    cursor += r.items.length
    return { key: r.key, title: r.title, blurb: r.blurb, formula: r.formula, needsUser: r.needsUser, note: r.note || '', meta: r.meta || '', items }
  })
}

/* For the admin "Recommendations" page: the user groups and what each group bought. */
export const getGroupOverview = async () => {
  const { byUser } = await loadPurchases()

  // orders can outlive their account or product (re-seeding, deletions): leave those out of this report
  const [buyers, stillListed] = await Promise.all([
    User.find({ _id: { $in: [...byUser.keys()] } }).select('_id').lean(),
    Product.find({ _id: { $in: [...byUser.values()].flatMap((s) => [...s]) } }).select('_id').lean(),
  ])
  const buyerIds = new Set(buyers.map((u) => String(u._id)))
  const listedIds = new Set(stillListed.map((p) => String(p._id)))
  for (const [u, bought] of byUser) {
    const kept = [...bought].filter((p) => listedIds.has(String(p)))
    if (!buyerIds.has(String(u)) || !kept.length) byUser.delete(u)
    else byUser.set(u, new Set(kept))
  }
  const groups = buildGroups(byUser)

  const userIds = groups.flat()
  const productIds = new Set()
  for (const u of userIds) for (const p of byUser.get(u)) productIds.add(p)

  const [users, products] = await Promise.all([
    User.find({ _id: { $in: userIds } }).select('name').lean(),
    Product.find({ _id: { $in: [...productIds] } }).select('name images category price').lean(),
  ])
  const nameOf = new Map(users.map((u) => [String(u._id), u.name]))
  const productOf = new Map(products.map((p) => [String(p._id), p]))

  return {
    weights: WEIGHTS,
    totalBuyers: byUser.size,
    groupedBuyers: userIds.length,
    groups: groups.map((g, i) => {
      const counts = new Map()
      for (const u of g) for (const p of byUser.get(u)) counts.set(p, (counts.get(p) || 0) + 1)
      return {
        id: i + 1,
        size: g.length,
        members: g.map((id) => ({ _id: id, name: nameOf.get(id) || 'Unknown' })),
        products: [...counts.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([id, boughtBy]) => ({
            _id: id,
            name: productOf.get(id)?.name || 'Removed product',
            category: productOf.get(id)?.category || '',
            image: productOf.get(id)?.images?.[0] || '',
            boughtBy,
          })),
      }
    }),
  }
}