import express from 'express'
import {
  registerUser, loginUser, getMe, updateMe, changePassword,
  sendOTP, verifyOTP, forgotPassword, resetPassword, googleAuth,
} from '../controllers/authController.js'
import { protect } from '../middlewares/authMiddleware.js'
import { authLimiter, otpLimiter } from '../middlewares/rateLimiters.js'

const router = express.Router()

router.post('/register', authLimiter, registerUser)
router.post('/login', authLimiter, loginUser)
router.post('/google', authLimiter, googleAuth)
router.post('/send-otp', otpLimiter, sendOTP)
router.post('/verify-otp', otpLimiter, verifyOTP)
router.post('/forgot-password', otpLimiter, forgotPassword)
router.put('/reset-password', otpLimiter, resetPassword)

router.get('/me', protect, getMe)
router.put('/me', protect, updateMe)
router.put('/change-password', protect, authLimiter, changePassword)

export default router
