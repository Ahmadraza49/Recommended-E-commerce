import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true },

    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    brand: { type: String, default: '' },

    category: { type: String, required: true, index: true },
    subCategory: { type: String, default: '' },
    tags: [{ type: String }],

    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, default: 0, min: 0 },
    stockQuantity: { type: Number, required: true, default: 0, min: 0 },

    images: [{ type: String, required: true }],
    colors: [{ type: String }],
    sizes: [{ type: String }],

    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    aiReviewSummary: { type: String, default: '' },
    views: { type: Number, default: 0 },

    isFeatured: { type: Boolean, default: false },
    isFlashSale: { type: Boolean, default: false },
    // 'inactive' = hidden by an admin (AdminProducts toggle)
    status: { type: String, enum: ['active', 'inactive', 'draft', 'archived'], default: 'active' },
  },
  { timestamps: true }
)

productSchema.index({ name: 'text', description: 'text', tags: 'text', brand: 'text' })

export default mongoose.model('Product', productSchema)
