import asyncHandler from 'express-async-handler'
import Product from '../models/Product.js'
import Store from '../models/Store.js'
import { resolveSearch, looseWordsRegex } from '../utils/searchQuery.js'

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// @desc    Live search suggestions (products, stores, categories)
// @route   GET /api/search/suggest?q=
// @access  Public
export const suggest = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 60)
  if (q.length < 2) {
    return res.json({ success: true, data: { products: [], stores: [], categories: [] } })
  }

  // plural-tolerant, widening product search: "shirts" finds "Shirt"; an unknown word falls back to
  // similar items and finally to popular ones (tier 1 = exact, 2/3 = similar, 4 = popular)
  const { filter, tier } = await resolveSearch(q, { status: 'active' })
  const words = looseWordsRegex(q) || new RegExp(escapeRegex(q), 'i')

  const [products, stores, categories] = await Promise.all([
    Product.find(filter)
      .select('name slug images price discountPrice category')
      .sort('-views')
      .limit(5)
      .lean(),
    Store.find({ name: words }).select('name slug logo isVerified').limit(4).lean(),
    Product.distinct('category', { status: 'active', category: words }),
  ])

  res.json({
    success: true,
    data: {
      tier,
      products: products.map((p) => ({
        _id: p._id,
        name: p.name,
        slug: p.slug,
        image: p.images?.[0] || '',
        price: p.discountPrice || p.price,
        category: p.category,
      })),
      stores: stores.map((s) => ({
        _id: s._id,
        name: s.name,
        slug: s.slug,
        isVerified: s.isVerified,
        // uploaded logos are stored as big data-URLs — skip those to keep this response tiny
        logo: s.logo && s.logo.length < 500 ? s.logo : '',
      })),
      categories: categories.slice(0, 4),
    },
  })
})