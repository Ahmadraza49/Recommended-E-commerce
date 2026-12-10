import mongoose from 'mongoose'

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // null = platform-wide
    discountType: { type: String, enum: ['percentage', 'flat'], default: 'percentage' },
    discountValue: { type: Number, required: true },
    minOrderAmount: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    usageLimit: { type: Number, default: 100 },
    usedCount: { type: Number, default: 0 },
    // Buyers who have redeemed this coupon — each buyer may use a code once
    usedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    // Only buyers who claimed the new-account welcome offer may use it
    welcomeOnly: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

export default mongoose.model('Coupon', couponSchema)
