import asyncHandler from 'express-async-handler'
import Review from '../models/Review.js'
import Product from '../models/Product.js'
import Order from '../models/Order.js'
import { summarizeReviews } from '../services/aiService.js'

const recalculateProductRating = async (productId) => {
  const reviews = await Review.find({ product: productId })
  const numReviews = reviews.length
  const rating = numReviews ? reviews.reduce((s, r) => s + r.rating, 0) / numReviews : 0
  // Clear the AI summary so the next visitor gets one that includes this review
  await Product.findByIdAndUpdate(productId, {
    rating: Math.round(rating * 10) / 10,
    numReviews,
    aiReviewSummary: '',
  })
}

// @desc    Get reviews for a product
// @route   GET /api/products/:productId/reviews
// @access  Public
export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.productId })
    .populate('user', 'name avatar')
    .sort('-createdAt')
  res.json({ success: true, data: reviews })
})

// @desc    Can the logged-in user review this product? (bought + received, not reviewed yet)
// @route   GET /api/products/:productId/reviews/can-review
// @access  Private
export const canReviewProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params

  const alreadyReviewed = await Review.exists({ product: productId, user: req.user._id })
  if (alreadyReviewed) {
    return res.json({ success: true, data: { canReview: false, reason: 'already_reviewed' } })
  }

  const purchased = await Order.exists({
    user: req.user._id,
    'items.product': productId,
    status: 'delivered',
  })
  if (!purchased) {
    return res.json({ success: true, data: { canReview: false, reason: 'not_purchased' } })
  }

  res.json({ success: true, data: { canReview: true, reason: 'ok' } })
})

// @desc    Submit a review (must have purchased the product)
// @route   POST /api/products/:productId/reviews
// @access  Private
export const createReview = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating)
  const comment = String(req.body.comment || '').trim()
  const { productId } = req.params

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400)
    throw new Error('Please choose a rating from 1 to 5 stars')
  }
  if (comment.length < 3) {
    res.status(400)
    throw new Error('Please write a short comment')
  }

  const purchased = await Order.findOne({
    user: req.user._id,
    'items.product': productId,
    status: 'delivered',
  })
  if (!purchased) {
    res.status(400)
    throw new Error('You can only review products you have purchased and received')
  }

  const existing = await Review.findOne({ product: productId, user: req.user._id })
  if (existing) {
    res.status(400)
    throw new Error('You have already reviewed this product')
  }

  const review = await Review.create({
    product: productId,
    user: req.user._id,
    order: purchased._id,
    rating,
    comment,
  })

  await recalculateProductRating(productId)

  res.status(201).json({ success: true, data: review })
})

// @desc    AI-generated summary of a product's reviews
// @route   GET /api/products/:productId/reviews/summary
// @access  Public
export const getReviewSummary = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId)
  if (!product) {
    res.status(404)
    throw new Error('Product not found')
  }

  // Cached until a new review arrives (recalculateProductRating clears it)
  if (product.aiReviewSummary) {
    return res.json({ success: true, data: product.aiReviewSummary, cached: true })
  }

  const reviews = await Review.find({ product: req.params.productId })
  if (!reviews.length) {
    return res.json({ success: true, data: 'No reviews yet.' })
  }

  const summary = await summarizeReviews(reviews)
  // updateOne, not save(): avoids touching the rest of the document
  await Product.updateOne({ _id: product._id }, { aiReviewSummary: summary })

  res.json({ success: true, data: summary })
})