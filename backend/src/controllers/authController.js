import asyncHandler from 'express-async-handler'
import crypto from 'crypto'
import { OAuth2Client } from 'google-auth-library'
import User from '../models/User.js'
import { generateToken, generateOTP, hashToken } from '../utils/helpers.js'
import { sendOTPEmail, sendPasswordResetEmail, sendPasswordChangedEmail, sendWelcomeEmail } from '../services/emailService.js'

const googleClient = process.env.GOOGLE_CLIENT_ID ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID) : null

// Emails are stored lowercase (User schema) — normalise input the same way so
// "Ali@Mail.com" finds the account saved as "ali@mail.com".
const normEmail = (email) => String(email || '').trim().toLowerCase()

const SIGNUP_CODE_MINUTES = 10
const SIGNUP_MAX_ATTEMPTS = 5
const SIGNUP_RESEND_SECONDS = 60

// An email+password account whose mailbox hasn't been proven yet
const isPendingSignup = (user) => user.needsVerification && !user.isVerified

// What the frontend stores for a signed-in user
const sessionData = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  store: user.store,
  token: generateToken(user._id),
})

// Make a fresh 6-digit code for a pending account and email it. Returns whether the email went out.
const issueSignupCode = async (user) => {
  const otp = generateOTP()
  user.otp = hashToken(otp) // stored hashed
  user.otpExpires = Date.now() + SIGNUP_CODE_MINUTES * 60 * 1000
  user.otpAttempts = 0
  await user.save({ validateBeforeSave: false })
  return sendOTPEmail(user.email, otp)
}

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res) => {
  const { name, password, role } = req.body
  const email = normEmail(req.body.email)

  if (!name?.trim() || !email || !password) {
    res.status(400)
    throw new Error('Name, email and password are required')
  }
  if (String(password).length < 6) {
    res.status(400)
    throw new Error('Password must be at least 6 characters')
  }

  const wantedRole = role === 'seller' ? 'seller' : 'buyer'
  let user = await User.findOne({ email })

  if (user && !isPendingSignup(user)) {
    res.status(400)
    throw new Error('An account with this email already exists')
  }

  if (user) {
    // Someone started signing up with this address but never entered the code. Let the next
    // attempt take over, so a stranger typing your email can't lock you out of it.
    user.name = name
    user.password = password
    user.role = wantedRole
    await user.save()
  } else {
    user = await User.create({ name, email, password, role: wantedRole, needsVerification: true })
  }

  // No token yet: the account only works once the owner proves the mailbox is real.
  const emailSent = await issueSignupCode(user)

  res.status(201).json({
    success: true,
    data: { needsVerification: true, email: user.email, emailSent },
  })
})

// @desc    Login
// @route   POST /api/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req, res) => {
  const email = normEmail(req.body.email)
  const { password } = req.body

  if (!email || !password) {
    res.status(400)
    throw new Error('Email and password are required')
  }

  const user = await User.findOne({ email }).select('+password').populate('store', 'name slug logo')

  // Account created with Google has no local password — bcrypt would throw on it (500)
  if (user && !user.password) {
    res.status(401)
    throw new Error('This account uses Google sign-in — please continue with Google')
  }
  if (!user || !(await user.matchPassword(password))) {
    res.status(401)
    throw new Error('Invalid email or password')
  }

  // Password is right but the email was never confirmed: send a fresh code and ask for it.
  if (isPendingSignup(user)) {
    const emailSent = await issueSignupCode(user)
    return res.status(403).json({
      success: false,
      needsVerification: true,
      email: user.email,
      emailSent,
      message: 'Please verify your email first — we sent you a new code.',
    })
  }

  res.json({ success: true, data: sessionData(user) })
})

// @desc    Get logged-in user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user })
})

// @desc    Update profile
// @route   PUT /api/auth/me
// @access  Private
export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, avatar } = req.body
  const user = await User.findById(req.user._id)

  user.name = name ?? user.name
  user.phone = phone ?? user.phone
  user.avatar = avatar ?? user.avatar

  await user.save()
  res.json({ success: true, data: user })
})

// @desc    Change password while logged in (needs the current one)
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body

  if (!currentPassword || !newPassword) {
    res.status(400)
    throw new Error('Current and new password are required')
  }
  if (String(newPassword).length < 6) {
    res.status(400)
    throw new Error('New password must be at least 6 characters')
  }

  const user = await User.findById(req.user._id).select('+password')
  if (!user.password) {
    res.status(400)
    throw new Error('This account uses Google sign-in and has no password to change')
  }
  if (!(await user.matchPassword(currentPassword))) {
    res.status(401)
    throw new Error('Current password is incorrect')
  }
  if (currentPassword === newPassword) {
    res.status(400)
    throw new Error('New password must be different from the current one')
  }

  user.password = newPassword // hashed by the pre-save hook
  await user.save()
  sendPasswordChangedEmail(user.email, user.name).catch(() => {})
  res.json({ success: true, message: 'Password updated' })
})

// @desc    Resend the sign-up verification code (only for accounts still waiting to be verified)
// @route   POST /api/auth/send-otp
// @access  Public
export const sendOTP = asyncHandler(async (req, res) => {
  const email = normEmail(req.body.email)
  const user = await User.findOne({ email }).select('+otpExpires')

  // Same answer whether or not the account exists, so this endpoint can't be
  // used to discover which emails are registered (or to spam a verified user's inbox).
  const reply = { success: true, message: 'If this email is waiting for verification, a new code has been sent' }
  if (!user || !isPendingSignup(user)) return res.json(reply)

  // 60-second cooldown per account
  const lastSentAt = user.otpExpires ? user.otpExpires.getTime() - SIGNUP_CODE_MINUTES * 60 * 1000 : 0
  if (Date.now() - lastSentAt < SIGNUP_RESEND_SECONDS * 1000) return res.json(reply)

  const emailSent = await issueSignupCode(user)
  res.json({ ...reply, emailSent })
})

// @desc    Verify the sign-up code. On success the account is activated and signed in.
// @route   POST /api/auth/verify-otp
// @access  Public
export const verifyOTP = asyncHandler(async (req, res) => {
  const email = normEmail(req.body.email)
  const otp = String(req.body.otp || '').trim()
  const user = await User.findOne({ email })
    .select('+otp +otpExpires +otpAttempts')
    .populate('store', 'name slug logo')

  if (!user || !user.otp || !user.otpExpires || user.otpExpires < Date.now()) {
    res.status(400)
    throw new Error('That code is invalid or has expired — request a new one')
  }

  // a 6-digit code could be guessed, so it dies after a few wrong tries
  if ((user.otpAttempts || 0) >= SIGNUP_MAX_ATTEMPTS) {
    user.otp = undefined
    user.otpExpires = undefined
    await user.save({ validateBeforeSave: false })
    res.status(429)
    throw new Error('Too many wrong attempts — request a new code')
  }

  if (!otp || user.otp !== hashToken(otp)) {
    user.otpAttempts = (user.otpAttempts || 0) + 1
    await user.save({ validateBeforeSave: false })
    res.status(400)
    throw new Error('Incorrect code')
  }

  const wasPending = isPendingSignup(user)
  user.isVerified = true
  user.needsVerification = false
  user.otp = undefined
  user.otpExpires = undefined
  user.otpAttempts = undefined
  await user.save({ validateBeforeSave: false })

  // The welcome email goes out only now that the address is proven real
  if (wasPending) sendWelcomeEmail(user.email, user.name, user.role).catch(() => {})

  res.json({ success: true, data: sessionData(user) })
})

const RESET_CODE_MINUTES = 10
const RESET_MAX_ATTEMPTS = 5
const RESEND_COOLDOWN_SECONDS = 60

// @desc    Forgot password — emails a 6-digit verification code
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: normEmail(req.body.email) })

  // Don't reveal whether the email is registered
  const genericReply = { success: true, message: 'If an account exists for this email, a verification code has been sent' }
  if (!user) return res.json(genericReply)

  // Per-account cooldown: ignore a repeat request made within 60s of the last code (stops inbox spam
  // from many IPs). Same reply as always, so it reveals nothing.
  const lastSentAt = user.resetPasswordExpires ? user.resetPasswordExpires.getTime() - RESET_CODE_MINUTES * 60 * 1000 : 0
  if (Date.now() - lastSentAt < RESEND_COOLDOWN_SECONDS * 1000) return res.json(genericReply)

  const code = generateOTP()
  user.resetPasswordToken = hashToken(code) // stored hashed, like the sign-up OTP
  user.resetPasswordExpires = Date.now() + RESET_CODE_MINUTES * 60 * 1000
  user.resetAttempts = 0
  await user.save({ validateBeforeSave: false })

  await sendPasswordResetEmail(user.email, code, RESET_CODE_MINUTES)

  res.json(genericReply)
})

// @desc    Reset password using the emailed code
// @route   PUT /api/auth/reset-password
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const email = normEmail(req.body.email)
  const code = String(req.body.code || '').trim()
  const { password } = req.body

  if (!email || !code || !password) {
    res.status(400)
    throw new Error('Email, code and new password are required')
  }
  if (String(password).length < 6) {
    res.status(400)
    throw new Error('Password must be at least 6 characters')
  }

  const user = await User.findOne({ email }).select('+resetPasswordToken +resetPasswordExpires +resetAttempts')

  if (!user || !user.resetPasswordToken || user.resetPasswordExpires < Date.now()) {
    res.status(400)
    throw new Error('That code is invalid or has expired — request a new one')
  }

  // a 6-digit code could be guessed, so it dies after a few wrong tries
  if ((user.resetAttempts || 0) >= RESET_MAX_ATTEMPTS) {
    user.resetPasswordToken = undefined
    user.resetPasswordExpires = undefined
    await user.save({ validateBeforeSave: false })
    res.status(429)
    throw new Error('Too many wrong attempts — request a new code')
  }

  if (user.resetPasswordToken !== hashToken(code)) {
    user.resetAttempts = (user.resetAttempts || 0) + 1
    await user.save({ validateBeforeSave: false })
    res.status(400)
    throw new Error('Incorrect code')
  }

  user.password = password
  user.resetPasswordToken = undefined
  user.resetPasswordExpires = undefined
  user.resetAttempts = undefined
  await user.save()

  // not awaited: the reset already succeeded, a mail problem must not fail the request
  sendPasswordChangedEmail(user.email, user.name).catch(() => {})

  res.json({ success: true, message: 'Password reset successful — please log in' })
})

// @desc    Sign in / register with a Google ID token (Google Identity Services)
// @route   POST /api/auth/google
// @access  Public
export const googleAuth = asyncHandler(async (req, res) => {
  if (!googleClient) {
    res.status(500)
    throw new Error('Google sign-in is not configured on this server (missing GOOGLE_CLIENT_ID)')
  }

  const { credential } = req.body
  if (!credential) {
    res.status(400)
    throw new Error('Missing Google credential')
  }

  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID,
  })
  const payload = ticket.getPayload()

  let user = await User.findOne({ googleId: payload.sub }).populate('store', 'name slug logo')

  if (!user) {
    // Same email might already have a password-based account — link it
    // instead of creating a duplicate.
    user = await User.findOne({ email: payload.email })
    if (user) {
      user.googleId = payload.sub
      if (!user.avatar) user.avatar = payload.picture || ''
      if (isPendingSignup(user)) {
        // Somebody started a password signup with this address but never proved it. Google just proved
        // the real owner, so drop that unverified password — the stranger must not keep a way in.
        user.password = undefined
        user.needsVerification = false
        user.isVerified = true
      }
      await user.save({ validateBeforeSave: false })
    } else {
      user = await User.create({
        name: payload.name,
        email: payload.email,
        googleId: payload.sub,
        avatar: payload.picture || '',
        isVerified: true, // Google has already verified this email
      })
      // First time this person uses Apex -> send the buyer welcome email
      sendWelcomeEmail(user.email, user.name, user.role).catch(() => {})
    }
  }

  res.json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      store: user.store,
      token: generateToken(user._id),
    },
  })
})