// Must be the very first import — ES module imports are evaluated before any
// other top-level code in this file, so a plain `dotenv.config()` call placed
// after `import app from './src/app.js'` in the module graph would run too
// late (app.js already pulls in aiService.js, which reads process.env at
// import time). `import 'dotenv/config'` runs dotenv's config() as a side
// effect during its own evaluation, and sibling imports evaluate in the
// order they're declared — so this guarantees env vars are loaded first.
import 'dotenv/config'

import http from 'http'
import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import app from './src/app.js'
import { connectDB } from './src/config/db.js'

const PORT = process.env.PORT || 5000
// Safety net: a failed background task should be logged, not take the whole API down.
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err)
})
const server = http.createServer(app)

export const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' },
})

// The client sends its JWT in the handshake: io(URL, { auth: { token } }).
// Previously any client could 'join' any user's room and read their events.
io.use((socket, next) => {
  try {
    const { id } = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET)
    socket.userId = String(id)
    next()
  } catch {
    next(new Error('unauthorized'))
  }
})

io.on('connection', (socket) => {
  socket.join(`user:${socket.userId}`)
})

const start = async () => {
  await connectDB()
  server.listen(PORT, () => {
    console.log(`Apex API running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`)
  })
}

start()
