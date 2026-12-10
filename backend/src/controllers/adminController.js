import { createHash } from 'crypto'
import asyncHandler from 'express-async-handler'
import User from '../models/User.js'
import Product from '../models/Product.js'
import Order from '../models/Order.js'
import Store from '../models/Store.js'
import Notification from '../models/Notification.js'
import Cart from '../models/Cart.js'
import Wishlist from '../models/Wishlist.js'
import { sendStoreVerifiedEmail } from '../services/emailService.js'
import { reviewStoreApplication } from '../services/aiService.js'

const maskEmail = (e) => String(e || '').replace(/^(.).*(@.*)$/, '$1•••$2')
const maskPhone = (ph) => {
  const p = String(ph || '')
  return p ? p.slice(0, 4) + '••••' + p.slice(-2) : p
}

// @desc    Admin overview stats
// @route   GET /api/admin/overview
// @access  Private/Admin
export const getOverview = asyncHandler(async (req, res) => {
  const [users, sellers, products, orders, revenueAgg, revenueTrend, categoryBreakdown, statusBreakdown] = await Promise.all([
    User.countDocuments({ role: 'buyer' }),
    User.countDocuments({ role: 'seller' }),
    Product.countDocuments(),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]),
    Order.aggregate([
      { $match: { paymentStatus: 'paid', createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$totalPrice' } } },
      { $sort: { _id: 1 } },
    ]),
    Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ])

  // Sales per store (cancelled orders excluded)
  const [stores, storeAgg, productAgg, newUsers7d] = await Promise.all([
    Store.find().select('name slug logo owner followers isVerified').lean(),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.seller',
          orderIds: { $addToSet: '$_id' },
          units: { $sum: '$items.quantity' },
          sales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
    ]),
    Product.aggregate([{ $group: { _id: '$store', count: { $sum: 1 } } }]),
    User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
  ])
  const salesBySeller = Object.fromEntries(storeAgg.map((a) => [String(a._id), a]))
  const productsByStore = Object.fromEntries(productAgg.map((a) => [String(a._id), a.count]))
  const storeSales = stores
    .map((st) => {
      const a = salesBySeller[String(st.owner)]
      return {
        _id: st._id,
        name: st.name,
        slug: st.slug,
        logo: st.logo,
        isVerified: st.isVerified,
        followers: st.followers?.length || 0,
        products: productsByStore[String(st._id)] || 0,
        orders: a ? a.orderIds.length : 0,
        units: a?.units || 0,
        sales: a?.sales || 0,
      }
    })
    .sort((x, y) => y.sales - x.sales)

  res.json({
    success: true,
    data: {
      newUsers7d,
      storeSales,
      totalBuyers: users,
      totalSellers: sellers,
      totalProducts: products,
      totalOrders: orders,
      totalRevenue: revenueAgg[0]?.total || 0,
      revenueTrend: revenueTrend.map((r) => ({ date: r._id, revenue: r.revenue })),
      categoryBreakdown: categoryBreakdown.map((c) => ({ category: c._id, count: c.count })),
      statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
    },
  })
})

// @desc    List / manage users
// @route   GET /api/admin/users
// @access  Private/Admin
export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('-password').sort('-createdAt').lean()
  const data = req.user.isDemo
    ? users.map((u) => ({ ...u, email: maskEmail(u.email), phone: maskPhone(u.phone) }))
    : users
  res.json({ success: true, data })
})

// @desc    Delete / ban a user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) {
    res.status(404)
    throw new Error('User not found')
  }
  if (String(user._id) === String(req.user._id)) {
    res.status(400)
    throw new Error('You cannot delete your own admin account')
  }
  if (user.role === 'admin') {
    res.status(403)
    throw new Error('Admin accounts cannot be deleted from the dashboard')
  }

  // Clean up what belongs to the user so nothing is left orphaned.
  // Orders are kept on purpose — they are financial records for the buyer
  // and the other sellers involved.
  if (user.role === 'seller') {
    await Product.updateMany({ seller: user._id }, { status: 'inactive' })
    await Store.deleteOne({ owner: user._id })
  }
  await Promise.all([
    Cart.deleteOne({ user: user._id }),
    Wishlist.deleteOne({ user: user._id }),
    Notification.deleteMany({ user: user._id }),
    Store.updateMany({ followers: user._id }, { $pull: { followers: user._id } }),
  ])
  await user.deleteOne()

  res.json({ success: true, message: 'User removed' })
})

// @desc    List all sellers/stores
// @route   GET /api/admin/sellers
// @access  Private/Admin
export const getSellers = asyncHandler(async (req, res) => {
  // aiCheck is hidden from normal queries, so ask for it explicitly (admin only)
  let stores = await Store.find().select('+aiCheck').populate('owner', 'name email').lean()
  if (req.user.isDemo) {
    stores = stores.map((s) => ({ ...s, owner: s.owner && { ...s.owner, email: maskEmail(s.owner.email) } }))
  }
  res.json({ success: true, data: stores })
})

// @desc    Advisory AI check of a store application (cached per name/description)
// @route   GET /api/admin/sellers/:id/ai-check
// @access  Private/Admin
export const getStoreAiCheck = asyncHandler(async (req, res) => {
  const store = await Store.findById(req.params.id).select('+aiCheck')
  if (!store) {
    res.status(404)
    throw new Error('Store not found')
  }

  // one AI call per store — only re-run if the name or description changed
  const signature = createHash('md5').update(`${store.name}|${store.description}`).digest('hex')
  if (store.aiCheck?.signature === signature) {
    return res.json({ success: true, data: store.aiCheck })
  }

  const products = await Product.find({ store: store._id }).select('name').limit(10).lean()
  const result = await reviewStoreApplication(store, products.map((p) => p.name))

  store.aiCheck = { ...result, signature, checkedAt: new Date() }
  await store.save()

  res.json({ success: true, data: store.aiCheck })
})

// @desc    Verify a seller's store
// @route   PUT /api/admin/sellers/:id/verify
// @access  Private/Admin
export const verifySeller = asyncHandler(async (req, res) => {
  const store = await Store.findById(req.params.id).populate('owner', 'name email')
  if (!store) {
    res.status(404)
    throw new Error('Store not found')
  }

  // already verified — nothing to do, don't email the seller twice
  if (store.isVerified) {
    return res.json({ success: true, data: store })
  }

  store.isVerified = true
  await store.save()

  if (store.owner) {
    const base = process.env.CLIENT_URL || 'http://localhost:5173'

    await Notification.create({
      user: store.owner._id,
      type: 'system',
      title: 'Your store is verified',
      message: `Congratulations! "${store.name}" has been verified. You can now add your products.`,
      link: '/seller/products/new',
    })

    // fire and forget — a mail problem must not fail the verification itself
    sendStoreVerifiedEmail(store.owner.email, store.name, `${base}/seller/products/new`).catch(() => {})
  }

  res.json({ success: true, data: store })
})

// @desc    All orders (admin view)
// @route   GET /api/admin/orders
// @access  Private/Admin
export const getAllOrders = asyncHandler(async (req, res) => {
  let orders = await Order.find().populate('user', 'name email').sort('-createdAt').lean()
  if (req.user.isDemo) {
    orders = orders.map((o) => ({
      ...o,
      user: o.user && { ...o.user, email: maskEmail(o.user.email) },
      shippingAddress: o.shippingAddress && {
        ...o.shippingAddress,
        phone: maskPhone(o.shippingAddress.phone),
        street: '••••••',
      },
    }))
  }
  res.json({ success: true, data: orders })
})

// @desc    All products across every seller (admin moderation view)
// @route   GET /api/admin/products
// @access  Private/Admin
export const getAllProducts = asyncHandler(async (req, res) => {
  const { keyword } = req.query
  const filter = keyword ? { name: { $regex: keyword, $options: 'i' } } : {}
  const found = await Product.find(filter)
    .populate('store', 'name slug')
    .populate('seller', 'name email')
    .sort('-createdAt')

  const products = req.user.isDemo
    ? found.map((p) => {
        const o = p.toObject()
        if (o.seller) o.seller.email = maskEmail(o.seller.email)
        return o
      })
    : found
  res.json({ success: true, data: products })
})

// @desc    Toggle a product's active/inactive status (admin moderation)
// @route   PUT /api/admin/products/:id/status
// @access  Private/Admin
export const setProductStatus = asyncHandler(async (req, res) => {
  const { status } = req.body
  if (!['active', 'inactive'].includes(status)) {
    res.status(400)
    throw new Error("Status must be 'active' or 'inactive'")
  }
  const product = await Product.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true })
  if (!product) {
    res.status(404)
    throw new Error('Product not found')
  }
  res.json({ success: true, data: product })
})