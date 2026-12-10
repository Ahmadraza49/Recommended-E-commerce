// Demo data for the recommendation algorithm: 9 buyers in three separate groups (4, 2 and 3 users).
// Each group buys from its own themed bundle of products, so the groups are easy to see and explain.
//
//   node src/seed/seedRecommendationDemo.js           create (or re-create) the demo buyers and their orders
//   node src/seed/seedRecommendationDemo.js --clean   remove them again
//
// Demo logins:  rec.a1@apex.demo ... rec.c3@apex.demo   password: buyer12345
import dotenv from 'dotenv'
dotenv.config()

import { connectDB } from '../config/db.js'
import User from '../models/User.js'
import Product from '../models/Product.js'
import Order from '../models/Order.js'
import { generateTrackingId } from '../utils/helpers.js'

const clean = process.argv.includes('--clean')
const GROUPS = [
  { key: 'a', size: 4 },
  { key: 'b', size: 2 },
  { key: 'c', size: 3 },
]

await connectDB()

// remove any earlier demo buyers (and their orders)
const old = await User.find({ email: /^rec\.[abc]\d@apex\.demo$/i }).select('_id')
const oldIds = old.map((u) => u._id)
await Order.deleteMany({ user: { $in: oldIds } })
await User.deleteMany({ _id: { $in: oldIds } })
if (clean) {
  console.log(`Removed ${oldIds.length} demo recommendation buyers and their orders`)
  process.exit(0)
}

// pick three categories that have enough products
const products = await Product.find({ status: 'active' }).select('name images price discountPrice category seller').lean()
const byCategory = new Map()
for (const p of products) {
  if (!byCategory.has(p.category)) byCategory.set(p.category, [])
  byCategory.get(p.category).push(p)
}
const categories = [...byCategory.entries()]
  .filter(([, list]) => list.length >= 4)
  .sort((a, b) => b[1].length - a[1].length)
  .slice(0, 3)

if (categories.length < 3) {
  console.error('Need at least 3 categories with 4 or more active products to build the demo groups.')
  process.exit(1)
}

// a bundle = 4 products of its own category + 1 from the next group's category (so suggestions cross categories).
// The bundles never share a product, so the three groups stay separate.
const bundles = categories.map(([, list], i) => {
  const next = categories[(i + 1) % 3][1]
  return next.length >= 5 ? [...list.slice(0, 4), next[4]] : list.slice(0, 4)
})

const summary = []
for (let g = 0; g < GROUPS.length; g++) {
  const { key, size } = GROUPS[g]
  const bundle = bundles[g]
  const members = []

  for (let j = 0; j < size; j++) {
    const email = `rec.${key}${j + 1}@apex.demo`

    // every buyer takes a different window of 3 products from the bundle, so they overlap but are not identical
    const bought = [0, 1, 2].map((t) => bundle[(j + t) % bundle.length])
    // ...and has looked at two products from the bundle they did not buy (newest first)
    const notBought = bundle.filter((p) => !bought.includes(p))
    const viewed = [notBought[0], bought[0], notBought[1]].filter(Boolean)

    const user = await User.create({
      name: `Demo Buyer ${key.toUpperCase()}${j + 1}`,
      email,
      password: 'buyer12345',
      role: 'buyer',
      isVerified: true,
      recentlyViewed: viewed.map((p) => p._id),
    })

    const items = bought.map((p) => ({
      product: p._id,
      name: p.name,
      image: p.images?.[0] || 'https://placehold.co/400',
      price: p.discountPrice || p.price,
      quantity: 1,
      seller: p.seller,
    }))
    const itemsPrice = items.reduce((s, i) => s + i.price, 0)

    await Order.create({
      user: user._id,
      items,
      shippingAddress: {
        fullName: user.name, phone: '03001234567', province: 'Punjab', city: 'Bahawalpur',
        street: 'Demo street', postalCode: '63100',
      },
      paymentMethod: 'cod',
      paymentStatus: 'paid',
      itemsPrice,
      shippingPrice: 0,
      totalPrice: itemsPrice,
      status: 'delivered',
      trackingId: generateTrackingId(),
      statusHistory: [{ status: 'delivered', note: 'Demo data' }],
    })

    members.push(`${user.name} bought: ${bought.map((p) => p.name).join(', ')}`)
  }
  summary.push({ group: key.toUpperCase(), size, members })
}

console.log('\nDemo groups created:\n')
for (const s of summary) {
  console.log(`Group ${s.group} (${s.size} users)`)
  s.members.forEach((m) => console.log('  - ' + m))
  console.log('')
}
console.log('Logins: rec.a1@apex.demo ... rec.c3@apex.demo   password: buyer12345')
process.exit(0)