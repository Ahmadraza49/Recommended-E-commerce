import express from 'express'
import { subscribe, unsubscribe } from '../controllers/newsletterController.js'

const router = express.Router()

// Public routes: no login needed (guests can subscribe too)
router.post('/subscribe', subscribe)
router.get('/unsubscribe/:token', unsubscribe)

export default router