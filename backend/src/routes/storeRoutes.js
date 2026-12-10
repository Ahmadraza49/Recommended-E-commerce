import express from 'express'
import {
  createStore, getStoreBySlug, updateMyStore, toggleFollowStore,getMyStore,
} from '../controllers/storeController.js'
import { protect } from '../middlewares/authMiddleware.js'

const router = express.Router()

router.post('/', protect, createStore)
router.put('/mine', protect, updateMyStore)
router.get('/mine', protect, getMyStore) 
router.get('/:slug', getStoreBySlug)
router.post('/:id/follow', protect, toggleFollowStore)

export default router
