import mongoose from 'mongoose'
import asyncHandler from 'express-async-handler'
import { getRecommendations, compareAlgorithms, getGroupOverview } from '../services/recommendationService.js'
import { ALGORITHMS } from '../services/recommendationAlgorithms.js'

// who should the suggestions be for? the logged-in user — or, for an admin, any user (?asUser=)
const pickUser = (req) => {
  if (req.user?.role === 'admin' && mongoose.isValidObjectId(req.query.asUser)) return req.query.asUser
  return req.user?._id
}

// @desc    Suggestions for a product page (personalised when logged in). ?algo= picks the algorithm
// @route   GET /api/recommendations/product/:productId
// @access  Public (optional login)
export const getProductRecommendations = asyncHandler(async (req, res) => {
  const { productId } = req.params
  if (!mongoose.isValidObjectId(productId)) {
    res.status(400)
    throw new Error('Invalid product')
  }

  const algo = ALGORITHMS.some((a) => a.key === req.query.algo) ? req.query.algo : 'hybrid'
  const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 20)

  const minSupportCount = Math.min(Math.max(Number(req.query.minCount) || 1, 1), 10)

  const data = await getRecommendations({ productId, userId: pickUser(req), limit, algo, minSupportCount })
  if (!data) {
    res.status(404)
    throw new Error('Product not found')
  }
  res.json({ success: true, data })
})

// @desc    Run one product + buyer through every algorithm
// @route   GET /api/recommendations/compare?productId=&asUser=
// @access  Private/Admin
export const compareRecommendations = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.query.productId)) {
    res.status(400)
    throw new Error('Choose a product')
  }
  const data = await compareAlgorithms({ productId: req.query.productId, userId: pickUser(req), limit: 5 })
  if (!data) {
    res.status(404)
    throw new Error('Product not found')
  }
  res.json({ success: true, data })
})

// @desc    User groups built from purchases (for the admin page)
// @route   GET /api/recommendations/groups
// @access  Private/Admin
export const getRecommendationGroups = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getGroupOverview() })
})