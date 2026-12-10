import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import helmet from 'helmet'
import { apiLimiter } from './middlewares/rateLimiters.js'

import authRoutes from './routes/authRoutes.js'
import productRoutes from './routes/productRoutes.js'
import cartRoutes from './routes/cartRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import wishlistRoutes from './routes/wishlistRoutes.js'
import storeRoutes from './routes/storeRoutes.js'
import aiRoutes from './routes/aiRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import couponRoutes from './routes/couponRoutes.js'
import searchRoutes from './routes/searchRoutes.js'
import { notFound, errorHandler } from './middlewares/errorMiddleware.js'
import recommendationRoutes from './routes/recommendationRoutes.js'
import newsletterRoutes from './routes/newsletterRoutes.js'
const app = express()

// Behind a proxy (Render/Railway/Vercel) the real client IP is in X-Forwarded-For —
// needed so rate limits apply per visitor, not to the proxy as a whole.
app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }))
// 10mb stays because product/store images are still sent as base64 data URLs (ImageInput.jsx).
// Lower this once images go through Cloudinary uploads instead.
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'))

app.use('/api', apiLimiter)

app.get('/api/health', (req, res) => res.json({ success: true, message: 'Apex API is running' }))

app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/wishlist', wishlistRoutes)
app.use('/api/stores', storeRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/coupons', couponRoutes)
app.use('/api/search', searchRoutes)
app.use('/api/recommendations', recommendationRoutes)
app.use('/api/newsletter', newsletterRoutes)

// 404 + error handlers must stay LAST, after every route
app.use(notFound)
app.use(errorHandler)

export default app