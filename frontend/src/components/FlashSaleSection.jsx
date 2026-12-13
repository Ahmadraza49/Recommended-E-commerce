import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Zap, Star } from 'lucide-react'
import api from '../lib/api'
import { formatPrice } from '../lib/format'

function useMidnightCountdown() {
  const [remaining, setRemaining] = useState('')

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const midnight = new Date(now)
      midnight.setHours(24, 0, 0, 0)
      const diff = midnight - now
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0')
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0')
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0')
      setRemaining(`${h}:${m}:${s}`)
    }
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [])

  return remaining
}

export default function FlashSaleSection() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const countdown = useMidnightCountdown()

  useEffect(() => {
    api.get('/products', { params: { isFlashSale: true, limit: 6 } }).then(({ data }) => {
      setProducts(data.data)
      setLoading(false)
    })
  }, [])

  if (!loading && products.length === 0) return null

  return (
    <section className="mx-auto max-w-7xl px-6 lg:px-10 py-20">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div>
          <div className="flex items-center gap-2 text-signal mb-2">
            <Zap size={16} className="fill-signal" />
            <span className="text-xs font-mono uppercase tracking-wider">Flash sale</span>
          </div>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest">
            Today's deals
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-550 dark:text-slate-450">Ends in</span>
          <span className="font-mono text-sm px-3 py-1.5 rounded-lg bg-ink dark:bg-paper text-paper dark:text-ink">
            {countdown}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] rounded-2xl bg-slate-150/40 dark:bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((p, i) => {
            const pct = p.discountPrice
              ? Math.round(((p.price - p.discountPrice) / p.price) * 100)
              : 0
            return (
              <motion.div
                key={p._id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
              >
                <Link
                  to={`/products/${p.slug}`}
                  className="group flex gap-4 p-3 rounded-2xl border border-slate-150 dark:border-white/10 hover:border-signal/40 transition-colors"
                >
                  <div className="relative h-24 w-24 shrink-0 rounded-xl overflow-hidden bg-slate-150/40 dark:bg-white/5">
                    <img src={p.images?.[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    {pct > 0 && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-signal text-white text-[10px] font-mono font-medium">
                        -{pct}%
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex flex-col justify-center">
                    <p className="text-xs text-slate-550 dark:text-slate-450 truncate">{p.store?.name}</p>
                    <p className="text-sm font-medium truncate mt-0.5">{p.name}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="font-mono text-sm text-signal">{formatPrice(p.discountPrice || p.price)}</span>
                      {p.discountPrice > 0 && (
                        <span className="font-mono text-xs text-slate-450 line-through">{formatPrice(p.price)}</span>
                      )}
                    </div>
                    <span className="flex items-center gap-1 text-xs text-slate-550 dark:text-slate-450 mt-1">
                      <Star size={11} className="fill-signal text-signal" /> {p.numReviews > 0 ? p.rating.toFixed(1) : 'New'}
                    </span>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </section>
  )
}
