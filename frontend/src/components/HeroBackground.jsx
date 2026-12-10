import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion'
import { CATEGORIES } from '../lib/categories'

// floating category chips (cat = index in CATEGORIES, depth = parallax strength)
const CHIPS = [
  { cat: 4, x: '5%', y: '16%', depth: 26, dur: 7 },     // Watches
  { cat: 6, x: '40%', y: '7%', depth: 14, dur: 9 },     // Gaming
  { cat: 1, x: '84%', y: '11%', depth: 34, dur: 8 },    // Mobiles
  { cat: 2, x: '1.5%', y: '52%', depth: 18, dur: 10 },  // Fashion
  { cat: 5, x: '90%', y: '46%', depth: 22, dur: 7.5 },  // Cameras
  { cat: 0, x: '9%', y: '88%', depth: 30, dur: 9.5 },   // Electronics
  { cat: 3, x: '47%', y: '91%', depth: 16, dur: 8.5 },  // Home & Living
  { cat: 11, x: '80%', y: '86%', depth: 24, dur: 10.5 }, // Automotive
]

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 53 + 7) % 100}%`,
  size: 2 + (i % 3),
  dur: 6 + (i % 7),
  delay: (i % 5) * 0.6,
}))

const GRID_MASK = 'radial-gradient(ellipse 70% 60% at 50% 40%, #000 30%, transparent 100%)'
const gridStyle = (color) => ({
  backgroundImage: `linear-gradient(to right, ${color} 1px, transparent 1px), linear-gradient(to bottom, ${color} 1px, transparent 1px)`,
  backgroundSize: '56px 56px',
  maskImage: GRID_MASK,
  WebkitMaskImage: GRID_MASK,
})

function Chip({ chip, index, sx, sy, reduce }) {
  const c = CATEGORIES[chip.cat]
  const x = useTransform(sx, (v) => v * chip.depth)
  const y = useTransform(sy, (v) => v * chip.depth)

  return (
    <div className="absolute hidden md:block" style={{ left: chip.x, top: chip.y }}>
      <motion.div style={{ x, y }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: [0, -14, 0] }}
          transition={{
            default: { duration: 0.8, delay: 0.4 + index * 0.1 },
            y: { duration: chip.dur, repeat: Infinity, ease: 'easeInOut', delay: index * 0.5 },
          }}
          className="flex items-center gap-2 rounded-full border border-slate-150/80 dark:border-white/10 bg-white/60 dark:bg-white/5 backdrop-blur-md px-3.5 py-2 text-xs text-slate-550 dark:text-slate-450 shadow-sm"
        >
          <c.icon size={14} className="text-signal" />
          {c.name}
        </motion.div>
      </motion.div>
    </div>
  )
}

export default function HeroBackground() {
  const ref = useRef(null)
  const reduce = useReducedMotion()

  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 60, damping: 18 })
  const sy = useSpring(my, { stiffness: 60, damping: 18 })

  // blobs drift opposite to the mouse, chips follow it
  const b1x = useTransform(sx, (v) => v * -40)
  const b1y = useTransform(sy, (v) => v * -40)
  const b2x = useTransform(sx, (v) => v * 50)
  const b2y = useTransform(sy, (v) => v * 30)

  useEffect(() => {
    const el = ref.current
    if (!el || reduce) return
    const onMove = (e) => {
      const r = el.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      el.style.setProperty('--mx', `${x}px`)
      el.style.setProperty('--my', `${y}px`)
      mx.set(x / r.width - 0.5)
      my.set(y / r.height - 0.5)
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [reduce])

  const loop = (anim, dur) =>
    reduce ? {} : { animate: anim, transition: { duration: dur, repeat: Infinity, ease: 'easeInOut' } }

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* moving grid (one for light mode, one for dark mode) */}
      <motion.div
        className="absolute inset-0 dark:hidden"
        style={gridStyle('rgba(11,11,13,0.07)')}
        animate={reduce ? undefined : { backgroundPosition: ['0px 0px', '56px 56px'] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="absolute inset-0 hidden dark:block"
        style={gridStyle('rgba(255,255,255,0.07)')}
        animate={reduce ? undefined : { backgroundPosition: ['0px 0px', '56px 56px'] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      />

      {/* aurora blobs */}
      <motion.div style={{ x: b1x, y: b1y }} className="absolute -top-40 -left-24">
        <motion.div
          className="h-[34rem] w-[34rem] rounded-full bg-signal/25 dark:bg-signal/30 blur-[110px]"
          {...loop({ x: [0, 60, 0], y: [0, 40, 0], scale: [1, 1.12, 1] }, 14)}
        />
      </motion.div>

      <motion.div style={{ x: b2x, y: b2y }} className="absolute top-10 -right-32">
        <motion.div
          className="h-[30rem] w-[30rem] rounded-full bg-violet-500/20 dark:bg-violet-500/25 blur-[110px]"
          {...loop({ x: [0, -50, 0], y: [0, 50, 0], scale: [1, 1.1, 1] }, 17)}
        />
      </motion.div>

      <motion.div className="absolute -bottom-52 left-1/3">
        <motion.div
          className="h-[28rem] w-[28rem] rounded-full bg-cyan-400/20 dark:bg-cyan-400/15 blur-[110px]"
          {...loop({ x: [0, 70, 0], y: [0, -30, 0] }, 19)}
        />
      </motion.div>

      {/* cursor spotlight */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(420px circle at var(--mx, 70%) var(--my, 30%), rgba(46,92,255,0.14), transparent 65%)',
        }}
      />

      {/* rising particles */}
      {!reduce &&
        PARTICLES.map((p, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full bg-signal/40"
            style={{ left: p.left, top: p.top, width: p.size, height: p.size }}
            animate={{ y: [0, -36, 0], opacity: [0.15, 0.7, 0.15] }}
            transition={{ duration: p.dur, repeat: Infinity, ease: 'easeInOut', delay: p.delay }}
          />
        ))}

      {/* floating category chips */}
      {CHIPS.map((chip, i) => (
        <Chip key={chip.cat} chip={chip} index={i} sx={sx} sy={sy} reduce={reduce} />
      ))}

      {/* soft fade into the next section */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper to-transparent dark:from-ink" />
    </div>
  )
}