import asyncHandler from 'express-async-handler'
import Product from '../models/Product.js'
import Store from '../models/Store.js'
import {
  chatWithAI, parseSearchQuery, generateRecommendations, generateSellerInsights,
  suggestStoreNames, writeStoreDescription, writeProductCopy,
} from '../services/aiService.js'

import { resolveSearch, tokenize } from '../utils/searchQuery.js'

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// @desc    AI chatbot
// @route   POST /api/ai/chat
// @access  Public (works better logged in)
export const aiChat = asyncHandler(async (req, res) => {
  const message = String(req.body.message || '').trim()
  if (!message) {
    res.status(400)
    throw new Error('Message is required')
  }
  if (message.length > 1000) {
    res.status(400)
    throw new Error('Message is too long — please keep it under 1000 characters')
  }

  // Keep only the last 10 turns, each trimmed — enough context, bounded cost
  const history = (Array.isArray(req.body.history) ? req.body.history : [])
    .slice(-10)
    .map((h) => ({ role: h?.role, text: String(h?.text || '').slice(0, 1000) }))

  const catalog = await lookupCatalog(message, history)
  const reply = await chatWithAI(message, history, { catalog })
  res.json({ success: true, data: reply })
})

// words that carry no product meaning in a chat message ("do you have…", "mujhe … chahiye")
const CHAT_FILLERS = new Set([
  'do', 'you', 'have', 'has', 'any', 'is', 'are', 'there', 'it', 'its', 'this', 'that', 'what', 'which', 'can', 'could',
  'get', 'give', 'show', 'tell', 'find', 'want', 'wants', 'need', 'needs', 'looking', 'look', 'please', 'pls', 'hi', 'hello',
  'hey', 'me', 'my', 'we', 'your', 'how', 'much', 'many', 'price', 'cost', 'available', 'availability', 'stock', 'sell',
  'selling', 'buy', 'order', 'about', 'some', 'any', 'one', 'i', 'am', 'im', 'would', 'like', 'also', 'ok', 'okay',
  'mujhy', 'mujhe', 'mjhe', 'mjhy', 'muje', 'mera', 'meri', 'chahiye', 'chaye', 'chahye', 'chiye', 'chaiye', 'hai', 'hain',
  'ha', 'han', 'kya', 'ka', 'ki', 'ke', 'ko', 'me', 'mein', 'main', 'mn', 'aap', 'ap', 'apke', 'apka', 'kia', 'koi', 'ye',
  'yeh', 'wo', 'woh', 'kitne', 'kitna', 'ka', 'dikhao', 'batao', 'bata', 'do', 'dedo', 'lena', 'khareedna', 'sasta', 'achi',
  'acha', 'acchi', 'bhi',
  'pay', 'paying', 'payment', 'jazzcash', 'easypaisa', 'jazz', 'cash', 'card', 'cod', 'delivery', 'return', 'returns',
  'refund', 'cancel', 'coupon', 'code', 'track', 'can', 'with', 'via', 'aur', 'se', 'par', 'pe', 'kahan', 'kab', 'kaise', 'hy', 'hn', 'thk', 'abhi', 'sab',
])

// Looks the shopper's words up in the real store so the assistant never has to guess what is in stock.
// Returns plain text that goes into the prompt (or '' when the message is not about a product).
const lookupCatalog = async (message, history) => {
  try {
    const words = tokenize(message).filter((t) => !CHAT_FILLERS.has(t))
    // a follow-up like "and the price?" has no product word — reuse the last thing the shopper asked about
    const lastUser = [...history].reverse().find((h) => h.role === 'user')
    const fallback = lastUser ? tokenize(lastUser.text).filter((t) => !CHAT_FILLERS.has(t)) : []
    const terms = words.length ? words : fallback
    const categories = (await Product.distinct('category', { status: 'active' })).join(', ')

    if (!terms.length) {
      return `Store categories: ${categories}. (The shopper's message names no product, so no product search was run.)`
    }

    const { filter, tier } = await resolveSearch(terms.join(' '), { status: 'active' })
    // tier 1–2 = the store really stocks it; tier 3 = only loosely similar; tier 4 = nothing close
    if (tier >= 4) {
      return `Searched the store for "${terms.join(' ')}": NO matching products. Store categories: ${categories}.`
    }
    const found = await Product.find(filter)
      .sort('-views')
      .limit(5)
      .select('name brand category price discountPrice stockQuantity')
      .lean()
    const lines = found.map(
      (p) =>
        `- ${p.name}${p.brand ? ` (${p.brand})` : ''} · ${p.category} · Rs ${p.discountPrice || p.price} · ${
          p.stockQuantity > 0 ? 'in stock' : 'OUT OF STOCK'
        }`
    )
    return (
      `Searched the store for "${terms.join(' ')}": ${
        tier <= 2 ? 'these products match' : 'no exact match, only loosely similar products'
      }.\n${lines.join('\n')}\nStore categories: ${categories}.`
    )
  } catch {
    return '' // never let a lookup problem stop the chat
  }
}

// @desc    AI-powered natural language product search
// @route   POST /api/ai/smart-search
// @access  Public
export const aiSmartSearch = asyncHandler(async (req, res) => {
  const { query } = req.body
  if (!query?.trim()) {
    res.status(400)
    throw new Error('Query is required')
  }

  const categories = await Product.distinct('category')
  const filters = await parseSearchQuery(query, categories)

  const dbFilter = { status: 'active' }
  if (filters.category) dbFilter.category = filters.category
  if (filters.brand) dbFilter.brand = filters.brand
  if (filters.minPrice || filters.maxPrice) {
    // compare against what the shopper actually pays
    const paid = { $cond: [{ $gt: ['$discountPrice', 0] }, '$discountPrice', '$price'] }
    dbFilter.$expr = {
      $and: [
        ...(filters.minPrice ? [{ $gte: [paid, Number(filters.minPrice)] }] : []),
        ...(filters.maxPrice ? [{ $lte: [paid, Number(filters.maxPrice)] }] : []),
      ],
    }
  }
  // Search the way the navbar does (plural-tolerant, widening). If the strict filters (category / brand /
  // price) leave nothing, relax them step by step so the shopper always sees something close.
  const text = filters.keywords?.length ? filters.keywords.join(' ') : ''
  const run = async (base) => {
    const { filter, tier } = text ? await resolveSearch(text, base) : { filter: base, tier: 1 }
    const found = await Product.find(filter).sort('-views').limit(20).populate('store', 'name slug')
    return { found, tier }
  }

  // tier 4 means "nothing like it, here is what is popular" — before settling for that, relax the filters
  const matched = (r) => r.found.length > 0 && r.tier < 4
  let result = await run(dbFilter)
  if (!matched(result)) {
    // 2) drop the price range, 3) drop category/brand too
    const noPrice = { status: 'active', ...(dbFilter.category && { category: dbFilter.category }), ...(dbFilter.brand && { brand: dbFilter.brand }) }
    for (const base of [noPrice, { status: 'active' }]) {
      result = await run(base)
      if (matched(result)) break
    }
    result.tier = Math.max(result.tier, 2)
  }
  const { found: products, tier } = result

  res.json({ success: true, data: products, parsedFilters: filters, tier })
})

// @desc    Personalized AI recommendations for the logged-in user
// @route   GET /api/ai/recommendations
// @access  Private
export const aiRecommendations = asyncHandler(async (req, res) => {
  const user = req.user

  const recentProducts = await Product.find({ _id: { $in: user.recentlyViewed } }).select('name category')
  const categories = [...new Set(recentProducts.map((p) => p.category))]

  const candidates = categories.length
    ? await Product.find({ category: { $in: categories }, status: 'active' }).limit(40)
    : await Product.find({ status: 'active', isFeatured: true }).limit(40)

  if (!candidates.length) {
    return res.json({ success: true, data: [] })
  }

  const ranked = await generateRecommendations(
    {
      recentlyViewed: recentProducts.map((p) => p.name),
      categories,
      purchased: [],
    },
    candidates
  )

  const byId = Object.fromEntries(candidates.map((p) => [String(p._id), p]))
  const data = ranked
    .filter((r) => byId[r.id])
    .map((r) => ({ product: byId[r.id], reason: r.reason }))

  res.json({ success: true, data })
})

// @desc    AI seller analytics — plain-English insights from sales data
// @route   GET /api/ai/seller-insights
// @access  Private/Seller
export const aiSellerInsights = asyncHandler(async (req, res) => {
  // Lightweight aggregation — real implementation would pull from Order model
  const products = await Product.find({ seller: req.user._id }).select('name price stockQuantity rating numReviews')

  const salesData = {
    totalProducts: products.length,
    lowStock: products.filter((p) => p.stockQuantity < 5).map((p) => p.name),
    topRated: products.sort((a, b) => b.rating - a.rating).slice(0, 3).map((p) => p.name),
  }

  const insights = await generateSellerInsights(salesData)
  res.json({ success: true, data: insights })
})

// @desc    AI store-name ideas (+ checks if the typed name is already taken)
// @route   POST /api/ai/store-names
// @access  Private
export const aiStoreNames = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  if (name.length < 2) {
    res.status(400)
    throw new Error('Type a store name first')
  }

  const { names, fallback } = await suggestStoreNames(name, req.body.sells)
  const taken = !!(await Store.exists({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') }))

  res.json({ success: true, data: { names, taken, fallback } })
})

// @desc    AI-written store description
// @route   POST /api/ai/store-description
// @access  Private
export const aiStoreDescription = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  if (name.length < 2) {
    res.status(400)
    throw new Error('Enter your store name first')
  }

  const data = await writeStoreDescription(name, req.body.sells)
  res.json({ success: true, data })
})

// @desc    AI product description + tags + category from the product name
// @route   POST /api/ai/product-copy
// @access  Private/Seller
export const aiProductCopy = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  if (name.length < 3) {
    res.status(400)
    throw new Error('Enter the product name first')
  }

  const data = await writeProductCopy(name, req.body.brand)
  res.json({ success: true, data })
})