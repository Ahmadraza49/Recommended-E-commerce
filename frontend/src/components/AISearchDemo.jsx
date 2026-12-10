import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ArrowRight } from 'lucide-react'

const QUERY = 'I need a gaming laptop under Rs 200,000'

const RESULTS = [
  { name: 'Zenith RTX Pro 15', price: 'Rs 189,900', tag: 'RTX 4060 · 16GB RAM', match: '98% match' },
  { name: 'Vanta Strike G14', price: 'Rs 174,500', tag: 'Ryzen 9 · 165Hz', match: '95% match' },
  { name: 'Nomad Core X1', price: 'Rs 196,000', tag: 'RTX 4050 · 512GB SSD', match: '91% match' },
]

export default function AISearchDemo() {
  const [typed, setTyped] = useState('')
  const [phase, setPhase] = useState('typing') // typing -> thinking -> results

  useEffect(() => {
    let i = 0
    let cancelled = false

    const runCycle = () => {
      setTyped('')
      setPhase('typing')
      i = 0

      const typeInterval = setInterval(() => {
        if (cancelled) return clearInterval(typeInterval)
        i++
        setTyped(QUERY.slice(0, i))
        if (i >= QUERY.length) {
          clearInterval(typeInterval)
          setPhase('thinking')
          setTimeout(() => !cancelled && setPhase('results'), 900)
        }
      }, 38)

      return typeInterval
    }

    const interval = runCycle()
    const restart = setInterval(() => {
      if (!cancelled) runCycle()
    }, 8500)

    return () => {
      cancelled = true
      clearInterval(interval)
      clearInterval(restart)
    }
  }, [])

  return (
    <div className="relative w-full max-w-xl">
      <div className="rounded-2xl border border-slate-150 dark:border-white/10 bg-white/70 dark:bg-ink-surface/60 backdrop-blur-xl shadow-[0_20px_60px_-15px_rgba(11,11,13,0.15)] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-150 dark:border-white/10">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-pulseGlow rounded-full bg-signal opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-signal" />
          </span>
          <span className="text-xs font-mono text-slate-550 dark:text-slate-450 uppercase tracking-wide">
            Apex AI Search
          </span>
        </div>

        <div className="px-5 py-5 min-h-[3.5rem] flex items-center">
          <span className="font-mono text-[15px] sm:text-base text-ink dark:text-paper">
            {typed}
            <span className="inline-block w-[2px] h-4 bg-signal ml-0.5 animate-blink align-middle" />
          </span>
        </div>

        <AnimatePresence mode="wait">
          {phase === 'thinking' && (
            <motion.div
              key="thinking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-5 pb-5 flex items-center gap-2 text-sm text-slate-550 dark:text-slate-450"
            >
              <Sparkles size={15} className="text-signal" />
              Matching intent against 40,000+ listings…
            </motion.div>
          )}

          {phase === 'results' && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-3 pb-3 space-y-2"
            >
              {RESULTS.map((r, idx) => (
                <motion.div
                  key={r.name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.09 }}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 hover:bg-slate-150/40 dark:hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-signal/20 to-signal/5 border border-signal/20 flex items-center justify-center shrink-0">
                      <div className="h-3.5 w-3.5 rounded-sm bg-signal/70" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{r.name}</p>
                      <p className="text-xs text-slate-550 dark:text-slate-450 font-mono">{r.tag}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono">{r.price}</p>
                    <p className="text-[11px] text-signal font-mono">{r.match}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Link
        to="/search"
        className="mt-4 inline-flex items-center gap-1.5 text-sm text-slate-550 dark:text-slate-450 hover:text-signal transition-colors focus-ring"
      >
        Try the AI search yourself <ArrowRight size={14} />
      </Link>
    </div>
  )
}
