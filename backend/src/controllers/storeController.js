import asyncHandler from 'express-async-handler'
import Store from '../models/Store.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import { slugify } from '../utils/helpers.js'
import { sendStoreSubmittedEmail } from '../services/emailService.js'

// @desc    Create a seller store (upgrades buyer -> seller)
// @route   POST /api/stores
// @access  Private
export const createStore = asyncHandler(async (req, res) => {
  const existing = await Store.findOne({ owner: req.user._id })
  if (existing) {
    res.status(400)
    throw new Error('You already have a store')
  }

  const { name, description, logo, banner } = req.body
  if (!name?.trim()) {
    res.status(400)
    throw new Error('Store name is required')
  }
  const slug = slugify(name) + '-' + Date.now().toString().slice(-5)

  const store = await Store.create({ owner: req.user._id, name, slug, description, logo, banner })

  await User.findByIdAndUpdate(req.user._id, { role: 'seller', store: store._id })

  // Tell the seller the store was received and is waiting for admin verification
  sendStoreSubmittedEmail(req.user.email, req.user.name, store.name).catch(() => {})

  res.status(201).json({ success: true, data: store })
})

// @desc    Get store by slug + its products (public storefront)
// @route   GET /api/stores/:slug
// @access  Public
export const getStoreBySlug = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ slug: req.params.slug })
  if (!store) {
    res.status(404)
    throw new Error('Store not found')
  }

  const products = await Product.find({ store: store._id, status: 'active' })

  res.json({ success: true, data: { store, products } })
})

// @desc    Update own store
// @route   PUT /api/stores/mine
// @access  Private/Seller
export const updateMyStore = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ owner: req.user._id })
  if (!store) {
    res.status(404)
    throw new Error('Store not found')
  }

  // Only overwrite fields that were actually sent (undefined used to blank them)
  for (const f of ['name', 'description', 'logo', 'banner']) {
    if (req.body[f] !== undefined) store[f] = req.body[f]
  }
  await store.save()

  res.json({ success: true, data: store })
})

// @desc    Follow / unfollow a store
// @route   POST /api/stores/:id/follow
// @access  Private
export const toggleFollowStore = asyncHandler(async (req, res) => {
  const store = await Store.findById(req.params.id)
  if (!store) {
    res.status(404)
    throw new Error('Store not found')
  }

  const isFollowing = store.followers.some((f) => String(f) === String(req.user._id))
  if (isFollowing) store.followers = store.followers.filter((f) => String(f) !== String(req.user._id))
  else store.followers.push(req.user._id)

  await store.save()
  res.json({ success: true, following: !isFollowing, followerCount: store.followers.length })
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