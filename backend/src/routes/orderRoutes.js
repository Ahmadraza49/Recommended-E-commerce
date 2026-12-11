import express from 'express'
import {
  placeOrder, getMyOrders, getOrderById, trackOrder,
  updateOrderStatus, getSellerOrders, cancelMyOrder, requestReturn, resolveReturn,
} from '../controllers/orderController.js'
import { protect, authorize } from '../middlewares/authMiddleware.js'

const router = express.Router()
router.use(protect)

router.post('/', placeOrder)
router.get('/mine', getMyOrders)
router.get('/seller', authorize('seller', 'admin'), getSellerOrders)
router.get('/track/:trackingId', trackOrder)
router.get('/:id', getOrderById)
router.put('/:id/cancel', cancelMyOrder)
router.put('/:id/return', requestReturn)
router.put('/:id/return/resolve', authorize('seller', 'admin'), resolveReturn)
router.put('/:id/status', authorize('seller', 'admin'), updateOrderStatus)

export default router
