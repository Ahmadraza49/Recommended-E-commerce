import express from 'express'
import {
  validateCoupon, getWelcomeOffer, claimWelcomeOffer, getAvailableCoupons, getCoupons, createCoupon, updateCoupon, deleteCoupon,
} from '../controllers/couponController.js'
import { protect, authorize } from '../middlewares/authMiddleware.js'

const router = express.Router()
router.use(protect)

router.post('/validate', validateCoupon)
router.get('/available', getAvailableCoupons)
router.get('/welcome', getWelcomeOffer)
router.post('/welcome/claim', claimWelcomeOffer)

router.get('/', authorize('admin'), getCoupons)
router.post('/', authorize('admin'), createCoupon)
router.put('/:id', authorize('admin'), updateCoupon)
router.delete('/:id', authorize('admin'), deleteCoupon)

export default router
