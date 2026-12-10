import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: {
      type: String,
      required: function () { return !this.googleId }, // Google sign-ins don't need a local password
      minlength: 6,
      select: false,
    },
    role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
    avatar: { type: String, default: '' },
    phone: { type: String, default: '' },
    googleId: { type: String, default: null, index: true, sparse: true },

    // Seller-specific — populated once a buyer becomes a seller
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },

    // AI recommendation signals
    browsingHistory: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    recentlyViewed: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],

    // New-account welcome offer (15% off) — set when the buyer claims it from the popup
    welcomeOffer: {
      claimedAt: { type: Date, default: null },
      expiresAt: { type: Date, default: null },
    },

    isVerified: { type: Boolean, default: false },
    // true for accounts created with email + password until the emailed code is entered;
    // such an account cannot sign in yet. (Older accounts and Google accounts never have it.)
    needsVerification: { type: Boolean, default: false },
    otpAttempts: { type: Number, select: false },
    isDemo: { type: Boolean, default: false }, // read-only demo account
    otp: { type: String, select: false },
    otpExpires: { type: Date, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    resetAttempts: { type: Number, select: false },
  },
  { timestamps: true }
)

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
  next()
})

userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password)
}

export default mongoose.model('User', userSchema)
