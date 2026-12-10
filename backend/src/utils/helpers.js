import jwt from 'jsonwebtoken'
import crypto from 'crypto'

export const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })

// crypto.randomInt is cryptographically secure (Math.random is predictable)
export const generateOTP = () => String(crypto.randomInt(100000, 1000000))

// OTPs / reset tokens are stored hashed, so a database leak doesn't expose live codes
export const hashToken = (value) => crypto.createHash('sha256').update(String(value)).digest('hex')

export const generateTrackingId = () =>
  'APX' + Date.now().toString().slice(-8) + crypto.randomInt(100, 1000)


export const slugify = (text) =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
