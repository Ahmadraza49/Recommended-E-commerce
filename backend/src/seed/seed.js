import dotenv from 'dotenv'
dotenv.config()

import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import User from '../models/User.js'
import Store from '../models/Store.js'
import Product from '../models/Product.js'
import { categoryData, sellerSeeds, categoryToSeller } from '../data/seedData.js'
import { slugify } from '../utils/helpers.js'

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const pick = (arr, n) => [...arr].sort(() => 0.5 - Math.random()).slice(0, n)

const destroy = async () => {
  await Promise.all([User.deleteMany(), Store.deleteMany(), Product.deleteMany()])
  console.log('All data destroyed')
  process.exit()
}

const seed = async () => {
  await connectDB()

  console.log('Clearing existing data...')
  await Promise.all([User.deleteMany(), Store.deleteMany(), Product.deleteMany()])

  console.log('Creating admin...')
  await User.create({
    name: 'Apex Admin',
    email: 'admin@apex.demo',
    password: 'admin12345',
    role: 'admin',
    isVerified: true,
  })

  console.log('Creating a demo buyer...')
  await User.create({
    name: 'Ahmad Raza',
    email: 'buyer@apex.demo',
    password: 'buyer12345',
    role: 'buyer',
    isVerified: true,
  })

  console.log('Creating sellers + stores...')
  const sellerUsers = []
  const stores = []

  for (const s of sellerSeeds) {
    const user = await User.create({
      name: s.name,
      email: s.email,
      password: 'seller12345',
      role: 'seller',
      isVerified: true,
    })

    const store = await Store.create({
      owner: user._id,
      name: s.storeName,
      slug: slugify(s.storeName),
      description: `${s.storeName} — trusted seller on Apex marketplace.`,
      rating: Number((4 + Math.random()).toFixed(1)),
      numReviews: rand(20, 400),
      isVerified: true,
    })

    user.store = store._id
    await user.save()

    sellerUsers.push(user)
    stores.push(store)
  }

  console.log('Generating products...')
  let totalProducts = 0

  for (const [category, meta] of Object.entries(categoryData)) {
    const sellerIndex = categoryToSeller[category]
    const seller = sellerUsers[sellerIndex]
    const store = stores[sellerIndex]

    const productCount = rand(10, 15)
    const names = meta.names.length >= productCount ? meta.names : [...meta.names, ...meta.names]

    for (let i = 0; i < productCount; i++) {
      const name = `${pick(meta.brands, 1)[0]} ${names[i]}`
      const price = rand(meta.priceRange[0], meta.priceRange[1])
      const hasDiscount = Math.random() < 0.35
      const numReviews = rand(3, 240)

      await Product.create({
        seller: seller._id,
        store: store._id,
        name,
        slug: slugify(name) + '-' + Math.random().toString(36).slice(2, 7),
        description: `${name} — a premium pick from ${store.name}. Carefully sourced, quality-checked, and ready to ship across Pakistan.`,
        brand: name.split(' ')[0],
        category,
        tags: [category.toLowerCase(), name.split(' ')[0].toLowerCase()],
        price,
        discountPrice: hasDiscount ? Math.round(price * (0.8 + Math.random() * 0.1)) : 0,
        stockQuantity: rand(0, 120),
        // a product gets its own photos if meta.productImages has its name; otherwise random category photos
        images: meta.productImages?.[names[i]]?.length
          ? meta.productImages[names[i]]
          : pick(meta.images, Math.min(3, meta.images.length)),
        rating: Number((3.5 + Math.random() * 1.5).toFixed(1)),
        numReviews,
        isFeatured: Math.random() < 0.15,
        isFlashSale: hasDiscount && Math.random() < 0.4,
        status: 'active',
      })
      totalProducts++
    }
  }

  console.log(`Seed complete — ${totalProducts} products across ${Object.keys(categoryData).length} categories.`)
  console.log('\nDemo logins:')
  console.log('  Admin:  admin@apex.demo / admin12345')
  console.log('  Buyer:  buyer@apex.demo / buyer12345')
  sellerSeeds.forEach((s) => console.log(`  Seller: ${s.email} / seller12345  (${s.storeName})`))

  process.exit()
}

const run = async () => {
  if (process.argv.includes('--destroy')) await destroy()
  else await seed()
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
