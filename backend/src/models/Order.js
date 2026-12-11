import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { _id: false }
)

// A buyer's request to send a delivered order back (one per order)
const returnRequestSchema = new mongoose.Schema(
  {
    status: { type: String, enum: ['requested', 'approved', 'rejected', 'refunded'], default: 'requested' },
    reason: { type: String, required: true },
    note: { type: String, default: '' },
    requestedAt: { type: Date, default: Date.now },
    // what the seller / admin wrote when they approved or rejected it
    response: { type: String, default: '' },
    resolvedAt: Date,
  },
  { _id: false }
)

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [orderItemSchema],

    shippingAddress: {
      fullName: String,
      phone: String,
      province: String,
      city: String,
      street: String,
      postalCode: String,
    },

    paymentMethod: { type: String, enum: ['jazzcash', 'easypaisa', 'card', 'cod'], required: true },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },

    itemsPrice: { type: Number, required: true },
    shippingPrice: { type: Number, required: true, default: 0 },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String, default: null },
    totalPrice: { type: Number, required: true },

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
      default: 'pending',
    },
    returnRequest: { type: returnRequestSchema, default: undefined },
    trackingId: { type: String, unique: true, sparse: true },
    courier: { type: String, default: 'TCS' },
    statusHistory: [
      {
        status: String,
        note: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
)

export default mongoose.model('Order', orderSchema)
