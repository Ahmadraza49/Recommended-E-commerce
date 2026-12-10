import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Users, Loader2 } from 'lucide-react'
import api from '../../lib/api'
import { formatPrice } from '../../lib/format'

const selectCls =
  'w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring'

export default function AdminRecommendations() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [userId, setUserId] = useState('')
  const [productId, setProductId] = useState('')
  const [lab, setLab] = useState(null)
  const [labLoading, setLabLoading] = useState(false)

  useEffect(() => {
    api
      .get('/recommendations/groups')
      .then(({ data: res }) => {
        setData(res.data)
        const first = res.data.groups[0]
        if (first) {
          setUserId(first.members[0]._id)
          setProductId(first.products[0]._id)
        }
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load the groups'))
  }, [])

  // run every algorithm whenever the buyer or the product changes
  useEffect(() => {
    if (!productId || !userId) return
    let cancelled = false
    setLabLoading(true)
    api
      .get('/recommendations/compare', { params: { productId, asUser: userId } })
      .then(({ data: res }) => !cancelled && setLab(res.data))
      .catch(() => !cancelled && setLab([]))
      .finally(() => !cancelled && setLabLoading(false))
    return () => {
      cancelled = true
    }
  }, [productId, userId])

  const allMembers = useMemo(
    () => (data ? data.groups.flatMap((g) => g.members.map((m) => ({ ...m, group: g.id }))) : []),
    [data]
  )
  const allProducts = useMemo(() => {
    if (!data) return []
    const seen = new Map()
    data.groups.forEach((g) => g.products.forEach((p) => seen.set(p._id, p)))
    return [...seen.values()]
  }, [data])

  if (error) return <p className="text-sm text-red-500">{error}</p>
  if (!data) return <p className="text-slate-550 dark:text-slate-450">Loading…</p>

  return (
    <div>
      <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest mb-2">Recommendations</h1>
      <p className="text-sm text-slate-550 dark:text-slate-450 mb-8 max-w-2xl">
        Nine different ways to suggest products, all built from the same orders. The product pages use the hybrid;
        the algorithm lab below puts them side by side.
      </p>

      <div className="flex flex-wrap gap-2.5 mb-8">
        {[
          `${data.totalBuyers} buyers with orders`,
          `${data.groupedBuyers} of them in a group`,
          `${data.groups.length} groups`,
        ].map((t) => (
          <span key={t} className="px-3.5 py-1.5 rounded-full border border-slate-150 dark:border-white/10 text-sm text-slate-550 dark:text-slate-450">
            {t}
          </span>
        ))}
      </div>

      {/* Groups */}
      {data.groups.length === 0 ? (
        <div className="rounded-2xl border border-slate-150 dark:border-white/10 p-8 text-center text-sm text-slate-550 dark:text-slate-450">
          No groups yet — groups appear once buyers have ordered some of the same products. For a demo, run{' '}
          <code className="font-mono text-signal">node src/seed/seedRecommendationDemo.js</code> in the backend folder.
        </div>
      ) : (
        <>
          <h2 className="font-display font-semibold text-xl tracking-tightest mb-4">User groups</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
            {data.groups.map((g, i) => (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="rounded-2xl border border-slate-150 dark:border-white/10 p-5"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-8 w-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center">
                    <Users size={15} />
                  </span>
                  <p className="font-medium">Group {g.id}</p>
                  <span className="text-xs text-slate-450">· {g.size} users</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {g.members.map((m) => (
                    <span key={m._id} className="text-xs px-2.5 py-1 rounded-full bg-slate-150/50 dark:bg-white/5">
                      {m.name}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-450 mb-2">Products this group bought</p>
                <div className="space-y-2">
                  {g.products.map((p) => (
                    <div key={p._id} className="flex items-center gap-3 text-sm">
                      <span className="h-8 w-8 rounded-md overflow-hidden bg-slate-150/50 dark:bg-white/5 shrink-0">
                        {p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}
                      </span>
                      <span className="flex-1 truncate">{p.name}</span>
                      <span className="text-xs text-slate-450 shrink-0">{p.boughtBy}/{g.size} bought</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      {/* Algorithm lab */}
      {allMembers.length > 0 && (
        <>
          <h2 className="font-display font-semibold text-xl tracking-tightest mb-1">Algorithm lab</h2>
          <p className="text-sm text-slate-550 dark:text-slate-450 mb-4 max-w-2xl">
            Pick a buyer and a product page. Every algorithm answers the same question — what should this buyer see
            next? Products the buyer already bought are left out.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 max-w-2xl">
            <select value={userId} onChange={(e) => setUserId(e.target.value)} className={selectCls}>
              {allMembers.map((m) => (
                <option key={m._id} value={m._id} className="text-ink">
                  {m.name} (group {m.group})
                </option>
              ))}
            </select>
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className={selectCls}>
              {allProducts.map((p) => (
                <option key={p._id} value={p._id} className="text-ink">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {labLoading && (
            <p className="flex items-center gap-2 text-sm text-slate-450 mb-4">
              <Loader2 size={14} className="animate-spin" /> Running all algorithms…
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {(lab || []).map((a, i) => (
              <motion.div
                key={a.key}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="rounded-2xl border border-slate-150 dark:border-white/10 p-5 flex flex-col"
              >
                <p className="font-medium text-sm">{a.title}</p>
                <p className="text-xs text-slate-550 dark:text-slate-450 mt-1.5 leading-relaxed">{a.blurb}</p>
                <p className="font-mono text-[11px] text-signal mt-2 leading-relaxed">{a.formula}</p>
                {a.meta && <p className="text-[11px] text-slate-450 mt-2">{a.meta}</p>}

                <div className="mt-4 pt-4 border-t border-slate-150 dark:border-white/10 space-y-3 flex-1">
                  {a.items.length === 0 ? (
                    <p className="text-xs text-slate-450">{a.note || 'No suggestions.'}</p>
                  ) : (
                    a.items.map((it) => (
                      <div key={it.product._id} className="flex items-start gap-3">
                        <span className="h-10 w-10 rounded-lg overflow-hidden bg-slate-150/50 dark:bg-white/5 shrink-0">
                          {it.product.images?.[0] && (
                            <img src={it.product.images[0]} alt="" className="h-full w-full object-cover" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm truncate">{it.product.name}</p>
                          <p className="text-[11px] text-slate-450 leading-snug">{it.reason}</p>
                        </div>
                        <span className="font-mono text-xs shrink-0">{formatPrice(it.product.discountPrice || it.product.price)}</span>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}