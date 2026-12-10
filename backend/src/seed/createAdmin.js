import dotenv from 'dotenv'
dotenv.config()

import { connectDB } from '../config/db.js'
import User from '../models/User.js'

const [email, password, flag] = process.argv.slice(2)

if (!email || !password) {
  console.log('Usage: npm run admin:create -- <email> <password> [--demo]')
  process.exit(1)
}

const run = async () => {
  await connectDB()
  const isDemo = flag === '--demo'

  let user = await User.findOne({ email: email.toLowerCase() }).select('+password')
  if (!user) {
    user = new User({ name: isDemo ? 'Apex Demo Admin' : 'Apex Admin', email, password })
  } else {
    user.password = password
  }
  user.role = 'admin'
  user.isVerified = true
  user.isDemo = isDemo
  await user.save()

  console.log(`${isDemo ? 'Read-only demo admin' : 'Admin'} ready: ${email}`)
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})