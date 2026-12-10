import express from 'express'
import {
  getProducts, getProductBySlug, getRelatedProducts,
  createProduct, updateProduct, deleteProduct, getMyProducts,getActiveCategories,
} from '../controllers/productController.js'
  import { getProductReviews, createReview, getReviewSummary, canReviewProduct } from '../controllers/reviewController.js'
import { protect, authorize, optionalAuth } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.get('/', getProducts)
router.get('/mine', protect, authorize('seller', 'admin'), getMyProducts)
router.post('/', protect, authorize('seller', 'admin'), createProduct)
router.get('/categories', getActiveCategories)
router.get('/:slug', optionalAuth, getProductBySlug)
router.get('/:slug/related', getRelatedProducts)

router.put('/:id', protect, authorize('seller', 'admin'), updateProduct)
router.delete('/:id', protect, authorize('seller', 'admin'), deleteProduct)

router.get('/:productId/reviews', getProductReviews)
router.post('/:productId/reviews', protect, createReview)
  router.get('/:productId/reviews/can-review', protect, canReviewProduct)
router.get('/:productId/reviews/summary', getReviewSummary)

export default router
