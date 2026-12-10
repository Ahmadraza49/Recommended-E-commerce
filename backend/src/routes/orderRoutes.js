import express from 'express'
import {
  placeOrder, getMyOrders, getOrderById, trackOrder,
  updateOrderStatus, getSellerOrders, cancelMyOrder,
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
router.put('/:id/status', authorize('seller', 'admin'), updateOrderStatus)

export default router
