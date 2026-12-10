import rateLimit from 'express-rate-limit'

// Shared response shape so the frontend's getErrorMessage() shows a readable message.
const make = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message },
  })

// Whole API — generous; only stops runaway scripts.
export const apiLimiter = make(15, 1000, 'Too many requests — please slow down and try again shortly.')

// Login / register / Google sign-in — blocks password brute-forcing.
export const authLimiter = make(15, 20, 'Too many login attempts — please try again in 15 minutes.')

// OTP send/verify + forgot/reset password — a 6-digit code must not be guessable.
export const otpLimiter = make(15, 30, 'Too many attempts — please wait 15 minutes and try again.')

// Gemini-backed endpoints — protects the API quota / bill.
export const aiLimiter = make(1, 15, 'The AI is getting a lot of requests from you — please wait a minute.')
