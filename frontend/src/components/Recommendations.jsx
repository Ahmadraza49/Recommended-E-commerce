import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, ShoppingBag, Layers, TrendingUp, Sparkles } from 'lucide-react'
import api from '../lib/api'
import { formatPrice } from '../lib/format'
import { useAuthStore } from '../store/authStore'

// short badge text + colour. The first four are the hybrid's signals, the rest are the single algorithms.
const STYLE = {
  group: { icon: Users, label: 'Your group bought this', cls: 'bg-purple-500 text-white' },
  co: { icon: ShoppingBag, label: 'Same buyers also bought', cls: 'bg-emerald-500 text-white' },
  assoc: { icon: ShoppingBag, label: 'Frequently bought together', cls: 'bg-emerald-500 text-white' },
  content: { icon: Layers, label: 'Similar product', cls: 'bg-signal text-white' },
  pop: { icon: TrendingUp, label: 'Popular right now', cls: 'bg-amber-500 text-white' },
  kmeans: { icon: Users, label: 'Your cluster bought this', cls: 'bg-purple-500 text-white' },
  userknn: { icon: Users, label: 'Buyers like you', cls: 'bg-purple-500 text-white' },
  itemcf: { icon: ShoppingBag, label: 'Bought together', cls: 'bg-emerald-500 text-white' },
  apriori: { icon: ShoppingBag, label: 'Association rule', cls: 'bg-emerald-500 text-white' },
  trending: { icon: TrendingUp, label: 'Trending', cls: 'bg-amber-500 text-white' },
  session: { icon: Sparkles, label: 'Because you viewed', cls: 'bg-signal text-white' },
}

// `algo` picks the algorithm (default: the hybrid). `asUser` is for admins previewing another buyer.
export default function Recommendations({ productId, algo, asUser, showScores = false, title }) {
  const { user } = useAuthStore()
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!productId) return
    let cancelled = false
    setResult(null)
    const params = {}
    if (algo) params.algo = algo
    if (asUser) params.asUser = asUser
    api
      .get(`/recommendations/product/${productId}`, { params })
      .then(({ data }) => !cancelled && setResult(data.data))
      .catch(() => !cancelled && setResult({ items: [] }))
    return () => {
      cancelled = true
    }
  }, [productId, algo, asUser, user?._id])

  if (result && result.items.length === 0) return null

  return (
    <section className="mt-24">
      <h2 className="font-display font-semibold text-2xl tracking-tightest mb-6">
        {title || (user ? 'Picked for you' : 'You may also like')}
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {result === null
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] rounded-2xl bg-slate-150/40 dark:bg-white/5 animate-pulse" />
            ))
          : result.items.map(({ product: p, reasonKey, reason, score, parts }) => {
              const s = STYLE[reasonKey] || STYLE.content
              return (
                <Link
                  key={p._id}
                  to={`/products/${p.slug}`}
                  title={reason}
                  className="group rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10 hover:shadow-lg transition-all"
                >
                  <div className="relative aspect-square overflow-hidden bg-slate-150/40 dark:bg-white/5">
                    {p.images?.[0] && (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <span className={`absolute top-3 left-3 flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full ${s.cls}`}>
                      <s.icon size={11} /> {s.label}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-slate-550 dark:text-slate-450 font-mono truncate">{p.store?.name}</p>
                    <p className="text-sm font-medium truncate mt-0.5">{p.name}</p>
                    <p className="font-mono text-sm mt-1">{formatPrice(p.discountPrice || p.price)}</p>
                    {showScores && parts && (
                      <p className="text-[11px] text-slate-450 mt-2 leading-relaxed">
                        score {score} · group {parts.group} · same buyers {parts.co} · together {parts.assoc} · similar {parts.content} · popular {parts.pop}
                      </p>
                    )}
                  </div>
                </Link>
              )
            })}
      </div>
    </section>
  )
}