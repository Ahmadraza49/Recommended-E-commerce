import asyncHandler from 'express-async-handler'
import Order from '../models/Order.js'
import Cart from '../models/Cart.js'
import Product from '../models/Product.js'
import Notification from '../models/Notification.js'
import Coupon from '../models/Coupon.js'
import { hasActiveWelcomeOffer } from './couponController.js'
import { generateTrackingId } from '../utils/helpers.js'

// ── helpers ──────────────────────────────────────────────────────────────────

const STATUS_FLOW = ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered']
const ALL_STATUSES = [...STATUS_FLOW, 'cancelled']
// A buyer (or a seller) may only cancel before the parcel leaves the warehouse
const CANCELLABLE = ['pending', 'confirmed']

// Put reserved stock back — used when an order fails half-way or is cancelled
const restoreStock = (items) =>
  Promise.all(
    items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stockQuantity: i.quantity } }))
  )

// Give a coupon use back to the buyer when their order is cancelled
const releaseCoupon = (code, userId) =>
  code
    ? Coupon.updateOne({ code }, { $inc: { usedCount: -1 }, $pull: { usedBy: userId } })
    : Promise.resolve()

const cancelOrder = async (order, note) => {
  await restoreStock(order.items)
  await releaseCoupon(order.couponCode, order.user)
  order.status = 'cancelled'
  order.statusHistory.push({ status: 'cancelled', note })
  if (order.paymentStatus === 'paid') order.paymentStatus = 'refunded'
  await order.save()
}

const notify = (user, message, orderId) =>
  Notification.create({
    user,
    type: 'order_update',
    title: 'Order update',
    message,
    link: `/orders/${orderId}`,
  })

// @desc    Place an order from the current cart
// @route   POST /api/orders
// @access  Private
export const placeOrder = asyncHandler(async (req, res) => {
  const { shippingAddress = {}, paymentMethod, couponCode } = req.body

  if (!['cod', 'jazzcash', 'easypaisa', 'card'].includes(paymentMethod)) {
    res.status(400)
    throw new Error('Please choose a valid payment method')
  }
  // online payment is not connected yet — an order paid that way would stay "pending" forever
  if (paymentMethod !== 'cod') {
    res.status(400)
    throw new Error('Online payment is coming soon. Please choose Cash on Delivery.')
  }
  const missing = ['fullName', 'phone', 'city', 'street'].filter((f) => !String(shippingAddress[f] || '').trim())
  if (missing.length) {
    res.status(400)
    throw new Error('Please fill in your full name, phone, city and street address')
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product')
  if (!cart || cart.items.length === 0) {
    res.status(400)
    throw new Error('Your cart is empty')
  }

  // 1) Validate EVERYTHING before touching stock.
  //    Deleted products show up as null after populate — drop them from the cart.
  const gone = cart.items.filter((ci) => !ci.product || ci.product.status !== 'active')
  if (gone.length) {
    cart.items = cart.items.filter((ci) => ci.product && ci.product.status === 'active')
    await cart.save()
    res.status(400)
    throw new Error('Some items in your cart are no longer available and were removed. Please review your cart.')
  }

  const items = []
  let itemsPrice = 0
  for (const ci of cart.items) {
    const product = ci.product
    if (product.stockQuantity < ci.quantity) {
      res.status(400)
      throw new Error(
        product.stockQuantity > 0
          ? `Only ${product.stockQuantity} of "${product.name}" left in stock`
          : `"${product.name}" is out of stock`
      )
    }
    const unitPrice = product.discountPrice || product.price
    itemsPrice += unitPrice * ci.quantity
    items.push({
      product: product._id,
      name: product.name,
      image: product.images[0] || '',
      price: unitPrice,
      quantity: ci.quantity,
      seller: product.seller,
    })
  }

  const shippingPrice = itemsPrice > 5000 ? 0 : 250

  // 2) Reserve stock atomically. The {$gte} condition means two buyers racing
  //    for the last unit can't both succeed — the loser gets 0 modified.
  const reserved = []
  let claimedCoupon = null
  try {
    for (const item of items) {
      const r = await Product.updateOne(
        { _id: item.product, status: 'active', stockQuantity: { $gte: item.quantity } },
        { $inc: { stockQuantity: -item.quantity } }
      )
      if (r.modifiedCount !== 1) {
        res.status(409)
        throw new Error(`"${item.name}" just sold out — please update your cart`)
      }
      reserved.push(item)
    }

    // 3) Re-validate the coupon server-side and claim one use atomically
    //    (never trust a discount amount sent from the client).
    let discountAmount = 0
    if (couponCode?.trim()) {
      const code = couponCode.trim().toUpperCase()

      // the welcome coupon only works for a buyer who claimed it and is still inside its window
      const target = await Coupon.findOne({ code }).select('welcomeOnly')
      if (target?.welcomeOnly && !hasActiveWelcomeOffer(req.user)) {
        res.status(400)
        throw new Error('The welcome offer is only for new accounts that claimed it, and it has expired or was never claimed')
      }

      // every coupon, the welcome offer included, is once per buyer: the claim below fails
      // if this buyer is already in usedBy, so the offer ends with the first confirmed order
      claimedCoupon = await Coupon.findOneAndUpdate(
        {
          code,
          isActive: true,
          expiresAt: { $gte: new Date() },
          minOrderAmount: { $lte: itemsPrice },
          usedBy: { $ne: req.user._id },
          $expr: { $lt: ['$usedCount', '$usageLimit'] },
        },
        { $inc: { usedCount: 1 }, $push: { usedBy: req.user._id } },
        { new: true }
      )
      if (!claimedCoupon) {
        res.status(400)
        throw new Error('This coupon is no longer valid for your order (expired, used up, or already used by you)')
      }
      discountAmount =
        claimedCoupon.discountType === 'percentage'
          ? Math.round((itemsPrice * claimedCoupon.discountValue) / 100)
          : claimedCoupon.discountValue
      discountAmount = Math.min(discountAmount, itemsPrice)
    }

    const order = await Order.create({
      user: req.user._id,
      items,
      shippingAddress,
      paymentMethod,
      // No payment gateway is integrated yet, so NOTHING is marked paid at checkout.
      // COD becomes "paid" on delivery; online methods stay "pending" until a
      // gateway callback (JazzCash/EasyPaisa/Stripe) confirms the transaction.
      paymentStatus: 'pending',
      itemsPrice,
      shippingPrice,
      discountAmount,
      couponCode: claimedCoupon?.code || null,
      totalPrice: itemsPrice + shippingPrice - discountAmount,
      trackingId: generateTrackingId(),
      statusHistory: [{ status: 'pending', note: 'Order placed' }],
    })

    cart.items = []
    await cart.save()

    await notify(req.user._id, `Your order #${order.trackingId} has been placed successfully.`, order._id)
    // Let every seller in the order know they have something to ship
    const sellers = [...new Set(items.map((i) => String(i.seller)))]
    await Promise.all(
      sellers.map((s) => notify(s, `New order #${order.trackingId} contains your products.`, order._id))
    ).catch(() => {})

    res.status(201).json({ success: true, data: order })
  } catch (err) {
    // Roll back anything already reserved so stock/coupons don't leak
    await restoreStock(reserved).catch(() => {})
    if (claimedCoupon) await releaseCoupon(claimedCoupon.code, req.user._id).catch(() => {})
    throw err
  }
})

// @desc    Buyer cancels their own order (only before it ships)
// @route   PUT /api/orders/:id/cancel
// @access  Private (order owner)
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
  if (!order || String(order.user) !== String(req.user._id)) {
    res.status(404)
    throw new Error('Order not found')
  }
  if (!CANCELLABLE.includes(order.status)) {
    res.status(400)
    throw new Error(
      order.status === 'cancelled'
        ? 'This order is already cancelled'
        : 'This order has already shipped and can no longer be cancelled'
    )
  }

  await cancelOrder(order, String(req.body.reason || 'Cancelled by buyer').slice(0, 200))

  const sellers = [...new Set(order.items.map((i) => String(i.seller)))]
  await Promise.all(
    sellers.map((s) => notify(s, `Order #${order.trackingId} was cancelled by the buyer.`, order._id))
  ).catch(() => {})

  res.json({ success: true, data: order })
})

// @desc    Get logged-in user's orders
// @route   GET /api/orders/mine
// @access  Private
export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort('-createdAt')
  res.json({ success: true, data: orders })
})

// @desc    Get single order (owner, seller-of-item, or admin)
// @route   GET /api/orders/:id
// @access  Private
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email')
  if (!order) {
    res.status(404)
    throw new Error('Order not found')
  }

  const isOwner = String(order.user._id) === String(req.user._id)
  const isSeller = order.items.some((i) => String(i.seller) === String(req.user._id))
  if (!isOwner && !isSeller && req.user.role !== 'admin') {
    res.status(403)
    throw new Error('Not authorized to view this order')
  }

  res.json({ success: true, data: order })
})

// @desc    Track order by tracking ID (public-ish, still requires login)
// @route   GET /api/orders/track/:trackingId
// @access  Private
export const trackOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ trackingId: req.params.trackingId })
  if (!order) {
    res.status(404)
    throw new Error('No order found with this tracking ID')
  }
  res.json({
    success: true,
    data: {
      trackingId: order.trackingId,
      status: order.status,
      courier: order.courier,
      statusHistory: order.statusHistory,
    },
  })
})

// @desc    Update order status (seller/admin)
// @route   PUT /api/orders/:id/status
// @access  Private/Seller|Admin
//
// Rules:
//  - 'cancelled' is final — nobody can move an order out of it (stock is already back).
//  - Sellers only move orders FORWARD (pending → confirmed → shipped → …).
//  - A seller can cancel only before shipping, and only if every item in the
//    order is theirs — one seller must not cancel another seller's goods.
//  - Admins can also correct mistakes (e.g. move a wrongly "delivered" order back).
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const status = String(req.body.status || '')
  const note = String(req.body.note || '').slice(0, 200)

  if (!ALL_STATUSES.includes(status)) {
    res.status(400)
    throw new Error('Invalid order status')
  }

  const order = await Order.findById(req.params.id)
  if (!order) {
    res.status(404)
    throw new Error('Order not found')
  }

  const isAdmin = req.user.role === 'admin'
  const sellerIds = order.items.map((i) => String(i.seller))
  const isSeller = sellerIds.includes(String(req.user._id))
  if (!isSeller && !isAdmin) {
    res.status(403)
    throw new Error('Not authorized to update this order')
  }

  if (status === order.status) {
    return res.json({ success: true, data: order })
  }
  if (order.status === 'cancelled') {
    res.status(400)
    throw new Error('A cancelled order cannot be changed')
  }

  if (status === 'cancelled') {
    const ownsAll = sellerIds.every((id) => id === String(req.user._id))
    if (!isAdmin && !ownsAll) {
      res.status(403)
      throw new Error("This order also contains other sellers' items — only an admin can cancel it")
    }
    if (!isAdmin && !CANCELLABLE.includes(order.status)) {
      res.status(400)
      throw new Error('Orders can only be cancelled before they are shipped')
    }
    if (order.status === 'delivered') {
      res.status(400)
      throw new Error('A delivered order cannot be cancelled — handle it as a return/refund')
    }
    await cancelOrder(order, note || `Cancelled by ${isAdmin ? 'admin' : 'seller'}`)
    await notify(order.user, `Order #${order.trackingId} has been cancelled.`, order._id)
    return res.json({ success: true, data: order })
  }

  const from = STATUS_FLOW.indexOf(order.status)
  const to = STATUS_FLOW.indexOf(status)
  if (!isAdmin && to < from) {
    res.status(400)
    throw new Error('Order status can only move forward')
  }

  order.status = status
  order.statusHistory.push({ status, note })

  // Cash on delivery is paid when the courier hands the parcel over.
  // (If an admin moves a delivered order back, payment goes back to "pending".)
  if (order.paymentMethod === 'cod') {
    if (status === 'delivered' && order.paymentStatus === 'pending') order.paymentStatus = 'paid'
    else if (status !== 'delivered' && order.paymentStatus === 'paid') order.paymentStatus = 'pending'
  }

  await order.save()
  await notify(order.user, `Order #${order.trackingId} is now "${status.replace(/_/g, ' ')}".`, order._id)

  res.json({ success: true, data: order })
})

// ── returns ──────────────────────────────────────────────────────────────────

export const RETURN_WINDOW_DAYS = 14
const RETURN_REASONS = [
  'Item arrived damaged or defective',
  'Wrong item received',
  'Item not as described',
  'Size or fit is not right',
  'Changed my mind',
]

// when the parcel was handed over — the 14 days count from here
const deliveredAt = (order) => {
  const hit = [...(order.statusHistory || [])].reverse().find((h) => h.status === 'delivered')
  return new Date(hit?.at || order.updatedAt)
}

// @desc    Buyer asks to return a delivered order (within 14 days of delivery)
// @route   PUT /api/orders/:id/return
// @access  Private (order owner)
export const requestReturn = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
  if (!order || String(order.user) !== String(req.user._id)) {
    res.status(404)
    throw new Error('Order not found')
  }
  if (order.status !== 'delivered') {
    res.status(400)
    throw new Error('Only a delivered order can be returned')
  }
  if (order.returnRequest) {
    res.status(400)
    throw new Error('A return has already been requested for this order')
  }
  const daysSince = (Date.now() - deliveredAt(order).getTime()) / 86400000
  if (daysSince > RETURN_WINDOW_DAYS) {
    res.status(400)
    throw new Error(`The ${RETURN_WINDOW_DAYS}-day return window for this order has ended`)
  }
  const reason = String(req.body.reason || '')
  if (!RETURN_REASONS.includes(reason)) {
    res.status(400)
    throw new Error('Please choose a reason for the return')
  }
  const note = String(req.body.note || '').trim().slice(0, 300)

  order.returnRequest = { status: 'requested', reason, note }
  order.statusHistory.push({ status: 'return_requested', note: reason })
  await order.save()

  const sellers = [...new Set(order.items.map((i) => String(i.seller)))]
  await Promise.all(
    sellers.map((s) => notify(s, `Return requested for order #${order.trackingId}: ${reason}.`, order._id))
  ).catch(() => {})
  await notify(order.user, `Your return request for order #${order.trackingId} was sent to the seller.`, order._id)

  res.status(201).json({ success: true, data: order })
})

// @desc    Seller / admin answers a return: approve, reject, or mark it received + refunded
// @route   PUT /api/orders/:id/return/resolve
// @access  Private/Seller|Admin
export const resolveReturn = asyncHandler(async (req, res) => {
  const action = String(req.body.action || '')
  const response = String(req.body.response || '').trim().slice(0, 300)

  const order = await Order.findById(req.params.id)
  if (!order || !order.returnRequest) {
    res.status(404)
    throw new Error('No return request found for this order')
  }

  const isAdmin = req.user.role === 'admin'
  const sellerIds = order.items.map((i) => String(i.seller))
  // like cancelling: a seller may only act when the whole order is theirs
  if (!isAdmin && !sellerIds.every((id) => id === String(req.user._id))) {
    res.status(403)
    throw new Error(
      sellerIds.includes(String(req.user._id))
        ? "This order also contains other sellers' items — only an admin can handle its return"
        : 'Not authorized to handle this return'
    )
  }

  const rr = order.returnRequest
  if (action === 'approve' || action === 'reject') {
    if (rr.status !== 'requested') {
      res.status(400)
      throw new Error('This return has already been answered')
    }
    if (action === 'reject' && response.length < 3) {
      res.status(400)
      throw new Error('Please tell the buyer why the return was rejected')
    }
    rr.status = action === 'approve' ? 'approved' : 'rejected'
    rr.response = response
    rr.resolvedAt = new Date()
  } else if (action === 'refund') {
    if (rr.status !== 'approved') {
      res.status(400)
      throw new Error('Approve the return before marking it received and refunded')
    }
    await restoreStock(order.items)
    rr.status = 'refunded'
    rr.resolvedAt = new Date()
    if (order.paymentStatus === 'paid') order.paymentStatus = 'refunded'
  } else {
    res.status(400)
    throw new Error('Invalid action')
  }

  order.statusHistory.push({ status: `return_${rr.status}`, note: response })
  order.markModified('returnRequest')
  await order.save()

  const messages = {
    approved: `Your return for order #${order.trackingId} was approved. The courier will collect the item.`,
    rejected: `Your return for order #${order.trackingId} was not approved: ${response}`,
    refunded: `We received the item from order #${order.trackingId}. Your refund is being processed.`,
  }
  await notify(order.user, messages[rr.status], order._id)

  res.json({ success: true, data: order })
})

// @desc    Get orders containing the seller's products
// @route   GET /api/orders/seller
// @access  Private/Seller
export const getSellerOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ 'items.seller': req.user._id }).sort('-createdAt')
  res.json({ success: true, data: orders })
})
