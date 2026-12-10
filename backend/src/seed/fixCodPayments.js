// One-time fix: Cash-on-Delivery orders that were already delivered but still say "payment pending".
import dotenv from 'dotenv'
dotenv.config()

import { connectDB } from '../config/db.js'
import Order from '../models/Order.js'

await connectDB()

const result = await Order.updateMany(
  { status: 'delivered', paymentMethod: 'cod', paymentStatus: 'pending' },
  { $set: { paymentStatus: 'paid' } }
)

console.log(`Marked ${result.modifiedCount} delivered Cash-on-Delivery order(s) as paid`)
process.exit(0)
