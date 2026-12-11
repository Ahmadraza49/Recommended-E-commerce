import asyncHandler from 'express-async-handler'
import Coupon from '../models/Coupon.js'
import User from '../models/User.js'

export const WELCOME_CODE = 'WELCOME15'
const WELCOME_PERCENT = 15
const ELIGIBLE_ACCOUNT_DAYS = 7 // only accounts this young see / can claim the offer
const OFFER_VALID_DAYS = 14 // how long the claimed offer stays usable

// The welcome coupon is one shared platform coupon; it is created on first use.
const ensureWelcomeCoupon = () =>
  Coupon.findOneAndUpdate(
    { code: WELCOME_CODE },
    {
      $setOnInsert: {
        code: WELCOME_CODE,
        discountType: 'percentage',
        discountValue: WELCOME_PERCENT,
        minOrderAmount: 0,
        expiresAt: new Date('2099-12-31'),
        usageLimit: 1000000,
        welcomeOnly: true,
        isActive: true,
      },
    },
    { upsert: true, new: true }
  )

// True while the buyer's claimed welcome offer is still inside its validity window
export const hasActiveWelcomeOffer = (user) =>
  !!user?.welcomeOffer?.claimedAt && !!user.welcomeOffer.expiresAt && user.welcomeOffer.expiresAt > new Date()

const welcomeStatus = (user, coupon) => {
  const claimed = !!user.welcomeOffer?.claimedAt
  const used = !!coupon.usedBy?.some((id) => String(id) === String(user._id))
  const expired = claimed && !hasActiveWelcomeOffer(user)
  const ageDays = (Date.now() - new Date(user.createdAt).getTime()) / 86400000
  return {
    code: WELCOME_CODE,
    percent: WELCOME_PERCENT,
    validDays: OFFER_VALID_DAYS,
    eligible: !claimed && !used && user.role !== 'admin' && ageDays <= ELIGIBLE_ACCOUNT_DAYS,
    claimed,
    used,
    expired,
    // usable until the first order is placed (or 14 days pass, whichever is first)
    active: claimed && !used && !expired,
    expiresAt: user.welcomeOffer?.expiresAt || null,
  }
}

// @desc    Welcome-offer status for the signed-in user
// @route   GET /api/coupons/welcome
// @access  Private
export const getWelcomeOffer = asyncHandler(async (req, res) => {
  const coupon = await ensureWelcomeCoupon()
  res.json({ success: true, data: welcomeStatus(req.user, coupon) })
})

// @desc    Claim the 15% welcome offer (new accounts only; applies to one order)
// @route   POST /api/coupons/welcome/claim
// @access  Private
export const claimWelcomeOffer = asyncHandler(async (req, res) => {
  const coupon = await ensureWelcomeCoupon()
  const user = await User.findById(req.user._id)
  const before = welcomeStatus(user, coupon)

  if (before.claimed) return res.json({ success: true, data: before }) // claiming twice is harmless

  if (!before.eligible) {
    res.status(400)
    throw new Error('The welcome offer is only available to new accounts')
  }

  user.welcomeOffer = {
    claimedAt: new Date(),
    expiresAt: new Date(Date.now() + OFFER_VALID_DAYS * 86400000),
  }
  await user.save({ validateBeforeSave: false })

  res.json({ success: true, data: welcomeStatus(user, coupon) })
})

// @desc    Validate a coupon code against the current cart total (does NOT mark it as used)
// @route   POST /api/coupons/validate
// @access  Private
export const validateCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body
  const cartTotal = Number(req.body.cartTotal) || 0

  if (!code?.trim()) {
    res.status(400)
    throw new Error('Coupon code is required')
  }

  const coupon = await Coupon.findOne({ code: code.trim().toUpperCase(), isActive: true })

  if (!coupon) {
    res.status(404)
    throw new Error('Invalid or inactive coupon code')
  }
  if (coupon.expiresAt < new Date()) {
    res.status(400)
    throw new Error('This coupon has expired')
  }
  if (coupon.welcomeOnly && !hasActiveWelcomeOffer(req.user)) {
    res.status(400)
    throw new Error('Claim the welcome offer first — it is only for new accounts')
  }
  if (coupon.usedBy?.some((id) => String(id) === String(req.user._id))) {
    res.status(400)
    throw new Error('You have already used this coupon')
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    res.status(400)
    throw new Error('This coupon has reached its usage limit')
  }
  if (cartTotal < coupon.minOrderAmount) {
    res.status(400)
    throw new Error(`Minimum order of Rs. ${coupon.minOrderAmount} required for this coupon`)
  }

  const discountAmount =
    coupon.discountType === 'percentage'
      ? Math.round((cartTotal * coupon.discountValue) / 100)
      : coupon.discountValue

  res.json({
    success: true,
    data: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount: Math.min(discountAmount, cartTotal),
    },
  })
})

// @desc    Public offers this buyer can still use (shown at checkout)
// @route   GET /api/coupons/available
// @access  Private
export const getAvailableCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find({
    isActive: true,
    welcomeOnly: false, // the welcome offer is claimed separately
    seller: null,
    expiresAt: { $gte: new Date() },
    usedBy: { $ne: req.user._id },
    $expr: { $lt: ['$usedCount', '$usageLimit'] },
  })
    .select('code discountType discountValue minOrderAmount expiresAt')
    .sort('-discountValue')
    .limit(10)
  res.json({ success: true, data: coupons })
})

// @desc    List all coupons (admin)
// @route   GET /api/coupons
// @access  Private/Admin
export const getCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort('-createdAt').populate('usedBy', 'name email')
  res.json({ success: true, data: coupons })
})

// @desc    Create a coupon (admin)
// @route   POST /api/coupons
// @access  Private/Admin
export const createCoupon = asyncHandler(async (req, res) => {
  const { code, discountType, discountValue, minOrderAmount, expiresAt, usageLimit } = req.body

  const exists = await Coupon.findOne({ code: code?.trim().toUpperCase() })
  if (exists) {
    res.status(400)
    throw new Error('A coupon with this code already exists')
  }

  const coupon = await Coupon.create({
    code: code.trim().toUpperCase(),
    discountType,
    discountValue,
    minOrderAmount: minOrderAmount || 0,
    expiresAt,
    usageLimit: usageLimit || 100,
  })

  res.status(201).json({ success: true, data: coupon })
})

// @desc    Update a coupon (admin)
// @route   PUT /api/coupons/:id
// @access  Private/Admin
export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id)
  if (!coupon) {
    res.status(404)
    throw new Error('Coupon not found')
  }

  const fields = ['discountType', 'discountValue', 'minOrderAmount', 'expiresAt', 'usageLimit', 'isActive']
  fields.forEach((f) => {
    if (req.body[f] !== undefined) coupon[f] = req.body[f]
  })

  await coupon.save()
  res.json({ success: true, data: coupon })
})

// @desc    Delete a coupon (admin)
// @route   DELETE /api/coupons/:id
// @access  Private/Admin
export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id)
  if (!coupon) {
    res.status(404)
    throw new Error('Coupon not found')
  }
  await coupon.deleteOne()
  res.json({ success: true, data: {} })
})
