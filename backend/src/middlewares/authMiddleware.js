import jwt from 'jsonwebtoken'
import asyncHandler from 'express-async-handler'
import User from '../models/User.js'

export const protect = asyncHandler(async (req, res, next) => {
  let token

  if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1]
  }

  if (!token) {
    res.status(401)
    throw new Error('Not authorized — no token provided')
  }

  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    res.status(401)
    throw new Error('Not authorized — invalid or expired token')
  }

  // Outside the try: these errors keep their own message instead of being
  // swallowed into "invalid token" above.
  req.user = await User.findById(decoded.id).populate('store', 'name slug logo')
  if (!req.user) {
    res.status(401)
    throw new Error('Not authorized — user no longer exists')
  }
  if (req.user.isDemo && req.method !== 'GET') {
    res.status(403)
    throw new Error('This is a read-only demo account')
  }
  next()
})

export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    res.status(403)
    throw new Error(`Role '${req.user.role}' is not permitted to perform this action`)
  }
  next()
}

// Attaches req.user if a valid token is present, but never blocks the
// request when it's missing/invalid — for routes that are public but
// behave better when we know who's asking (e.g. product view tracking).
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = req.headers.authorization?.startsWith('Bearer')
    ? req.headers.authorization.split(' ')[1]
    : null

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      req.user = await User.findById(decoded.id)
    } catch {
      // invalid/expired token on a public route — just proceed as a guest
    }
  }
  next()
})