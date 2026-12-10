import express from 'express'
import {
  aiChat, aiSmartSearch, aiRecommendations, aiSellerInsights,
  aiStoreNames, aiStoreDescription, aiProductCopy,
} from '../controllers/aiController.js'
import { protect, authorize } from '../middlewares/authMiddleware.js'

import { aiLimiter } from '../middlewares/rateLimiters.js'

const router = express.Router()
// Every route here calls Gemini — throttle per visitor to protect the API quota
router.use(aiLimiter)

router.post('/chat', aiChat)
router.post('/smart-search', aiSmartSearch)
router.post('/store-names', protect, aiStoreNames)
router.post('/store-description', protect, aiStoreDescription)
router.post('/product-copy', protect, authorize('seller', 'admin'), aiProductCopy)
router.get('/recommendations', protect, aiRecommendations)
router.get('/seller-insights', protect, authorize('seller', 'admin'), aiSellerInsights)

export default router