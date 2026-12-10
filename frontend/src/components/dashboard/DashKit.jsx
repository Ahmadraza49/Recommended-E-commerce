import { useEffect } from 'react'
import { motion, animate, useMotionValue, useTransform } from 'framer-motion'

export const EASE = [0.22, 1, 0.36, 1]

/* ---------- motion variants ---------- */
export const stagger = (gap = 0.08, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
})

export const fadeUp = {
  hidden: { opacity: 0, y: 18, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: EASE } },
}

export const slideIn = {
  hidden: { opacity: 0, x: -28 },
  show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 140, damping: 18 } },
}

export const slideInRight = {
  hidden: { opacity: 0, x: 28 },
  show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 140, damping: 18 } },
}

/* ---------- count-up number ---------- */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-PK'), duration = 1.4 }) {
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => format(v))

  useEffect(() => {
    const controls = animate(mv, Number(value) || 0, { duration, ease: EASE })
    return () => controls.stop()
  }, [value])

  return <motion.span>{text}</motion.span>
}

/* ---------- pulsing "live" dot ---------- */
export function Pulse({ color = 'bg-emerald-400' }) {
  return (
    <span className="relative flex h-2 w-2">
      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${color}`} />
      <span className={`relative inline-flex h-2 w-2 rounded-full ${color}`} />
    </span>
  )
}

/* ---------- KPI card with hover spotlight ---------- */
const TONES = {
  blue: { blob: 'bg-signal/30', icon: 'bg-signal/10 text-signal', glow: '46,92,255' },
  emerald: { blob: 'bg-emerald-500/30', icon: 'bg-emerald-500/10 text-emerald-500', glow: '16,185,129' },
  amber: { blob: 'bg-amber-500/30', icon: 'bg-amber-500/10 text-amber-500', glow: '245,158,11' },
  rose: { blob: 'bg-rose-500/30', icon: 'bg-rose-500/10 text-rose-500', glow: '244,63,94' },
  purple: { blob: 'bg-purple-500/30', icon: 'bg-purple-500/10 text-purple-500', glow: '168,85,247' },
}

export function KpiCard({ icon: Icon, label, value, format, tone = 'blue', variants = fadeUp, hint }) {
  const t = TONES[tone]

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }

  return (
    <motion.div
      variants={variants}
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      onMouseMove={onMove}
      className="group relative overflow-hidden rounded-2xl border border-slate-150 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] backdrop-blur p-5"
    >
      <div className={`pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-500 ${t.blob}`} />
      <div
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `radial-gradient(200px circle at var(--mx) var(--my), rgba(${t.glow},0.14), transparent 70%)` }}
      />
      <div className="relative flex items-center justify-between">
        <p className="text-xs text-slate-550 dark:text-slate-450">{label}</p>
        <span className={`h-8 w-8 rounded-lg flex items-center justify-center ${t.icon}`}>
          <Icon size={15} />
        </span>
      </div>
      <p className="relative font-mono text-2xl mt-3">
        <CountUp value={value} format={format} />
      </p>
      {hint && <p className="relative text-xs text-slate-450 mt-1">{hint}</p>}
    </motion.div>
  )
}

/* ---------- panel (card that fades up) ---------- */
export function Panel({ children, className = '', variants = fadeUp }) {
  return (
    <motion.div
      variants={variants}
      className={`rounded-2xl border border-slate-150 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] backdrop-blur p-5 ${className}`}
    >
      {children}
    </motion.div>
  )
}

/* ---------- animated horizontal bar ---------- */
export function GrowBar({ pct, color = '#2E5CFF', delay = 0.4 }) {
  return (
    <div className="h-1.5 rounded-full bg-slate-150/70 dark:bg-white/10 overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(pct, 0)}%` }}
        transition={{ duration: 1.1, delay, ease: EASE }}
      />
    </div>
  )
}

/* ---------- animated radial progress ---------- */
export function Ring({ percent = 0, size = 112, stroke = 10, color = '#22c55e', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke}
          className="text-slate-150 dark:text-white/10"
        />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(percent, 100) / 100) }}
          transition={{ duration: 1.5, delay: 0.3, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  )
}