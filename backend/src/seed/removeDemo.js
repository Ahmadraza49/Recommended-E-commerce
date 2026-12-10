import dotenv from 'dotenv'
dotenv.config()

import { connectDB } from '../config/db.js'
import User from '../models/User.js'
import Store from '../models/Store.js'
import Product from '../models/Product.js'

const run = async () => {
  await connectDB()

  const demoSellers = await User.find({ email: /^seller\d+@apex\.demo$/i }).select('_id')
  const ids = demoSellers.map((u) => u._id)

  const p = await Product.deleteMany({ seller: { $in: ids } })
  const s = await Store.deleteMany({ owner: { $in: ids } })
  const u = await User.deleteMany({ _id: { $in: ids } })

  console.log(`Removed ${p.deletedCount} demo products, ${s.deletedCount} stores, ${u.deletedCount} demo sellers.`)
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})