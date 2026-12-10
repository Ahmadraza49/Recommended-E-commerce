import User from '../models/User.js'
import asyncHandler from 'express-async-handler'
import Product from '../models/Product.js'
import Store from '../models/Store.js'
import { slugify } from '../utils/helpers.js'
import { resolveSearch } from '../utils/searchQuery.js'

// Only these fields may come from the request body. Everything else — rating,
// numReviews, views, seller, store, slug, aiReviewSummary — is set by the server.
// (Previously the whole body was copied, so a seller could post rating: 5.)
const SELLER_FIELDS = [
  'name', 'description', 'brand', 'category', 'subCategory', 'tags',
  'price', 'discountPrice', 'stockQuantity', 'images', 'colors', 'sizes',
]
// Promotion / moderation flags are an admin decision
const ADMIN_FIELDS = [...SELLER_FIELDS, 'isFeatured', 'isFlashSale', 'status']

const pickProductFields = (body, role) => {
  const allowed = role === 'admin' ? ADMIN_FIELDS : SELLER_FIELDS
  const out = {}
  for (const f of allowed) if (body[f] !== undefined) out[f] = body[f]
  return out
}

const validatePricing = (data, res) => {
  const price = Number(data.price)
  const discount = Number(data.discountPrice || 0)
  if (discount && discount >= price) {
    res.status(400)
    throw new Error('Discount price must be lower than the regular price')
  }
}

// Sort options the catalog UI actually uses — anything else falls back to newest
const SORTS = new Set(['-createdAt', 'createdAt', 'price', '-price', '-rating', 'rating', '-views', '-numReviews', 'name', '-name'])
const MAX_LIMIT = 48

// @desc    Get products — search, filter, sort, paginate
// @route   GET /api/products
// @access  Public
export const getProducts = asyncHandler(async (req, res) => {
  const {
    keyword,
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    isFlashSale,
  } = req.query
  const sort = SORTS.has(req.query.sort) ? req.query.sort : '-createdAt'
  const page = Math.max(1, parseInt(req.query.page, 10) || 1)
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(req.query.limit, 10) || 12))

  const filter = { status: 'active' }

  // String() so a crafted query like ?category[$ne]=x can't inject a Mongo operator
  if (category) filter.category = String(category)
  if (brand) filter.brand = String(brand)
  if (minRating) filter.rating = { $gte: Number(minRating) }
  if (isFlashSale) filter.isFlashSale = true
  if (minPrice || maxPrice) {
    filter.price = {}
    if (minPrice) filter.price.$gte = Number(minPrice)
    if (maxPrice) filter.price.$lte = Number(maxPrice)
  }

  // keyword: plural-tolerant, widening search (see utils/searchQuery.js). `searchTier` > 1 means the
  // results are similar items rather than exact matches (4 = nothing similar, popular items shown).
  let searchTier = 1
  let finalFilter = filter
  if (keyword) {
    const found = await resolveSearch(String(keyword).slice(0, 80), filter)
    finalFilter = found.filter
    searchTier = found.tier
  }

  const skip = (Number(page) - 1) * Number(limit)

  const [products, total] = await Promise.all([
    Product.find(finalFilter)
      .populate('store', 'name slug logo rating')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit)),
    Product.countDocuments(finalFilter),
  ])

  res.json({
    success: true,
    searchTier,
    data: products,
    pagination: {
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      limit: Number(limit),
    },
  })
})

// @desc    Get single product by slug
// @route   GET /api/products/:slug
// @access  Public
export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).populate(
    'store',
    'name slug logo banner rating numReviews'
  )

  // Hidden / draft products are only visible to their seller and admins
  const canSeeHidden =
    req.user && (req.user.role === 'admin' || String(req.user._id) === String(product?.seller))
  if (!product || (product.status !== 'active' && !canSeeHidden)) {
    res.status(404)
    throw new Error('Product not found')
  }

  // track recently viewed for logged-in users (fire and forget)
  // (atomic $set instead of document.save(), so two requests at the same time
  //  can't clash with a VersionError, and a failure here must never crash the server)
  if (req.user) {
    const recentlyViewed = [
      product._id,
      ...req.user.recentlyViewed.filter((id) => String(id) !== String(product._id)),
    ].slice(0, 20)
    User.updateOne({ _id: req.user._id }, { $set: { recentlyViewed } })
      .exec()
      .catch(() => {})
  }

  // increment view count — but don't let a seller's own visits to their
  // product page inflate their own analytics
  if (!req.user || String(req.user._id) !== String(product.seller)) {
    Product.updateOne({ _id: product._id }, { $inc: { views: 1 } }).exec().catch(() => {})
  }

  res.json({ success: true, data: product })
})

// @desc    Get related products (same category, excluding self)
// @route   GET /api/products/:slug/related
// @access  Public
export const getRelatedProducts = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug })
  if (!product) {
    res.status(404)
    throw new Error('Product not found')
  }

  const related = await Product.find({
    category: product.category,
    _id: { $ne: product._id },
    status: 'active',
  })
    .limit(8)
    .populate('store', 'name slug')

  res.json({ success: true, data: related })
})

// @desc    Create product
// @route   POST /api/products
// @access  Private/Seller
export const createProduct = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ owner: req.user._id })
  if (!store) {
    res.status(400)
    throw new Error('You need a seller store before adding products')
  }
  // sellers can only list products once an admin has verified their store
  if (!store.isVerified && req.user.role !== 'admin') {
    res.status(403)
    throw new Error('Your store is waiting for admin verification. You can add products once it is verified.')
  }
  const data = pickProductFields(req.body, req.user.role)
  if (!data.name?.trim()) {
    res.status(400)
    throw new Error('Product name is required')
  }
  validatePricing(data, res)
  const slug = slugify(data.name) + '-' + Date.now().toString().slice(-5)

  const product = await Product.create({
    ...data,
    slug,
    seller: req.user._id,
    store: store._id,
  })

  res.status(201).json({ success: true, data: product })
})

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private/Seller (owner) or Admin
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
  if (!product) {
    res.status(404)
    throw new Error('Product not found')
  }

  if (String(product.seller) !== String(req.user._id) && req.user.role !== 'admin') {
    res.status(403)
    throw new Error('Not authorized to edit this product')
  }

  const data = pickProductFields(req.body, req.user.role)
  validatePricing({ price: data.price ?? product.price, discountPrice: data.discountPrice ?? product.discountPrice }, res)
  Object.assign(product, data)
  await product.save()

  res.json({ success: true, data: product })
})

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private/Seller (owner) or Admin
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
  if (!product) {
    res.status(404)
    throw new Error('Product not found')
  }

  if (String(product.seller) !== String(req.user._id) && req.user.role !== 'admin') {
    res.status(403)
    throw new Error('Not authorized to delete this product')
  }

  await product.deleteOne()
  res.json({ success: true, message: 'Product deleted' })
})

// @desc    Get products for the logged-in seller
// @route   GET /api/products/mine
// @access  Private/Seller
export const getMyProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ seller: req.user._id }).sort('-createdAt')
  res.json({ success: true, data: products })
})

// @desc    Categories that currently have at least one active product
// @route   GET /api/products/categories
// @access  Public
export const getActiveCategories = asyncHandler(async (req, res) => {
  const categories = await Product.distinct('category', { status: 'active' })
  res.json({ success: true, data: categories })
})