import mongoose from 'mongoose'

const subscriberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true, // one record per email address
      lowercase: true,
      trim: true,
    },
    isActive: { type: Boolean, default: true }, // false after unsubscribe
    unsubscribeToken: { type: String, required: true }, // secret used in the unsubscribe link
  },
  { timestamps: true } // createdAt = subscription date
)

export default mongoose.model('Subscriber', subscriberSchema)