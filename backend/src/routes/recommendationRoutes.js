import express from 'express'
import {
  getProductRecommendations, compareRecommendations, getRecommendationGroups,
} from '../controllers/recommendationController.js'
import { protect, authorize, optionalAuth } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.get('/product/:productId', optionalAuth, getProductRecommendations)
router.get('/compare', protect, authorize('admin'), compareRecommendations)
router.get('/groups', protect, authorize('admin'), getRecommendationGroups)

export default router