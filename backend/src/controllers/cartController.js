import asyncHandler from 'express-async-handler'
import Cart from '../models/Cart.js'
import Product from '../models/Product.js'

const MAX_QTY_PER_ITEM = 20

const parseQuantity = (value, res) => {
  const q = Number(value)
  if (!Number.isInteger(q) || q < 1 || q > MAX_QTY_PER_ITEM) {
    res.status(400)
    throw new Error(`Quantity must be a whole number from 1 to ${MAX_QTY_PER_ITEM}`)
  }
  return q
}

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId })
  if (!cart) cart = await Cart.create({ user: userId, items: [] })
  return cart
}

// @desc    Get current user's cart
// @route   GET /api/cart
// @access  Private
export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate(
    'items.product',
    'name slug price discountPrice images stockQuantity'
  )
  res.json({ success: true, data: cart || { items: [] } })
})

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private
export const addToCart = asyncHandler(async (req, res) => {
  const { productId, color = '', size = '' } = req.body
  const quantity = parseQuantity(req.body.quantity ?? 1, res)

  const product = await Product.findById(productId)
  if (!product || product.status !== 'active') {
    res.status(404)
    throw new Error('Product not found')
  }

  const cart = await getOrCreateCart(req.user._id)
  const existing = cart.items.find(
    (i) => String(i.product) === String(productId) && i.color === color && i.size === size
  )

  // Check the TOTAL that will be in the cart, not just this click
  const newQty = (existing?.quantity || 0) + quantity
  if (newQty > product.stockQuantity) {
    res.status(400)
    throw new Error(
      product.stockQuantity > 0
        ? `Only ${product.stockQuantity} in stock`
        : 'This product is out of stock'
    )
  }

  if (existing) existing.quantity = newQty
  else cart.items.push({ product: productId, quantity, color, size })

  await cart.save()
  res.status(201).json({ success: true, data: cart })
})

// @desc    Update item quantity
// @route   PUT /api/cart/:productId
// @access  Private
export const updateCartItem = asyncHandler(async (req, res) => {
  const quantity = parseQuantity(req.body.quantity, res)
  const cart = await getOrCreateCart(req.user._id)

  const item = cart.items.find((i) => String(i.product) === req.params.productId)
  if (!item) {
    res.status(404)
    throw new Error('Item not in cart')
  }

  const product = await Product.findById(item.product).select('stockQuantity')
  if (!product || quantity > product.stockQuantity) {
    res.status(400)
    throw new Error(product ? `Only ${product.stockQuantity} in stock` : 'Product no longer available')
  }

  item.quantity = quantity
  await cart.save()
  res.json({ success: true, data: cart })
})

// @desc    Remove item from cart
// @route   DELETE /api/cart/:productId
// @access  Private
export const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id)
  cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId)
  await cart.save()
  res.json({ success: true, data: cart })
})

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id)
  cart.items = []
  await cart.save()
  res.json({ success: true, data: cart })
})
