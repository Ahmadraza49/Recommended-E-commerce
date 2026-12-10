import asyncHandler from 'express-async-handler'
import Wishlist from '../models/Wishlist.js'

const getOrCreate = async (userId) => {
  let wl = await Wishlist.findOne({ user: userId })
  if (!wl) wl = await Wishlist.create({ user: userId, products: [] })
  return wl
}

// @desc    Get wishlist
// @route   GET /api/wishlist
// @access  Private
export const getWishlist = asyncHandler(async (req, res) => {
  const wl = await Wishlist.findOne({ user: req.user._id }).populate(
    'products',
    'name slug price discountPrice images rating'
  )
  res.json({ success: true, data: wl?.products || [] })
})

// @desc    Toggle product in wishlist
// @route   POST /api/wishlist/:productId
// @access  Private
export const toggleWishlist = asyncHandler(async (req, res) => {
  const wl = await getOrCreate(req.user._id)
  const { productId } = req.params

  const exists = wl.products.some((p) => String(p) === productId)
  if (exists) wl.products = wl.products.filter((p) => String(p) !== productId)
  else wl.products.push(productId)

  await wl.save()
  res.json({ success: true, data: wl.products, added: !exists })
})
// @desc    Get own store
// @route   GET /api/stores/mine
// @access  Private
export const getMyStore = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ owner: req.user._id })
  if (!store) {
    res.status(404)
    throw new Error('Store not found')
  }
  res.json({ success: true, data: store })
})