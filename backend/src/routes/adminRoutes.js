import express from 'express'
import {
  getOverview, getUsers, deleteUser, getSellers, verifySeller, getAllOrders, getAllProducts, setProductStatus, getStoreAiCheck,
} from '../controllers/adminController.js'
import { protect, authorize } from '../middlewares/authMiddleware.js'

const router = express.Router()
router.use(protect, authorize('admin'))

router.get('/overview', getOverview)
router.get('/users', getUsers)
router.delete('/users/:id', deleteUser)
router.get('/sellers', getSellers)
router.get('/sellers/:id/ai-check', getStoreAiCheck)
router.put('/sellers/:id/verify', verifySeller)
router.get('/orders', getAllOrders)
router.get('/products', getAllProducts)
router.put('/products/:id/status', setProductStatus)

export default router