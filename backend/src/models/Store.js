import mongoose from 'mongoose'

const storeSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: '' },
    logo: { type: String, default: '' },
    banner: { type: String, default: '' },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
        // advisory AI review for admins — hidden from every normal query (select: false)
    aiCheck: {
      type: new mongoose.Schema(
        {
          verdict: { type: String, default: '' },
          note: { type: String, default: '' },
          source: { type: String, default: '' },
          signature: { type: String, default: '' },
          checkedAt: { type: Date },
        },
        { _id: false }
      ),
      select: false,
    },
  },
  { timestamps: true }
)

export default mongoose.model('Store', storeSchema)
