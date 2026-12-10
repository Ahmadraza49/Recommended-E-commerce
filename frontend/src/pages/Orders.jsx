import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Package, Clock, CheckCircle2, Truck, PackageCheck, XCircle, ChevronRight, ShoppingBag, Wallet, Banknote,
} from 'lucide-react'
import api from '../lib/api'
import { formatPrice } from '../lib/format'

const STATUS = {
  pending: { label: 'Pending', icon: Clock, cls: 'text-amber-600 bg-amber-500/10', bar: 'bg-amber-500' },
  confirmed: { label: 'Confirmed', icon: CheckCircle2, cls: 'text-signal bg-signal/10', bar: 'bg-signal' },
  shipped: { label: 'Shipped', icon: Package, cls: 'text-signal bg-signal/10', bar: 'bg-signal' },
  out_for_delivery: { label: 'Out for delivery', icon: Truck, cls: 'text-signal bg-signal/10', bar: 'bg-signal' },
  delivered: { label: 'Delivered', icon: PackageCheck, cls: 'text-emerald-600 bg-emerald-500/10', bar: 'bg-emerald-500' },
  cancelled: { label: 'Cancelled', icon: XCircle, cls: 'text-red-500 bg-red-500/10', bar: 'bg-red-500' },
}

const FLOW = ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered']
const PAYMENT = { cod: 'Cash on delivery', jazzcash: 'JazzCash', easypaisa: 'EasyPaisa', card: 'Card' }

const TABS = [
  { key: 'all', label: 'All', match: () => true },
  { key: 'active', label: 'Active', match: (o) => o.status !== 'delivered' && o.status !== 'cancelled' },
  { key: 'delivered', label: 'Delivered', match: (o) => o.status === 'delivered' },
  { key: 'cancelled', label: 'Cancelled', match: (o) => o.status === 'cancelled' },
]

const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function Skeleton() {
  return (
    <div className="space-y-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-2xl border border-slate-150 dark:border-white/10 p-5 animate-pulse">
          <div className="h-4 w-40 rounded bg-slate-150/70 dark:bg-white/10 mb-4" />
          <div className="flex gap-2 mb-4">
            <div className="h-14 w-14 rounded-xl bg-slate-150/70 dark:bg-white/10" />
            <div className="h-14 w-14 rounded-xl bg-slate-150/70 dark:bg-white/10" />
          </div>
          <div className="h-2 w-full rounded bg-slate-150/70 dark:bg-white/10" />
        </div>
      ))}
    </div>
  )
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('all')

  useEffect(() => {
    api
      .get('/orders/mine')
      .then(({ data }) => setOrders(data.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your orders'))
      .finally(() => setLoading(false))
  }, [])

  const stats = useMemo(
    () => ({
      total: orders.length,
      active: orders.filter(TABS[1].match).length,
      spent: orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.totalPrice, 0),
    }),
    [orders]
  )

  const current = TABS.find((t) => t.key === tab)
  const shown = orders.filter(current.match)

  return (
    <div className="pt-28 pb-24 mx-auto max-w-4xl px-6 lg:px-10">
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-2">Your orders</h1>
      <p className="text-sm text-slate-550 dark:text-slate-450 mb-8">Track, review and revisit everything you have bought.</p>

      {loading ? (
        <Skeleton />
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-150 dark:border-white/15 p-12 text-center">
          <span className="mx-auto h-14 w-14 rounded-2xl bg-signal/10 text-signal flex items-center justify-center mb-5">
            <ShoppingBag size={24} />
          </span>
          <p className="font-medium mb-1">No orders yet</p>
          <p className="text-sm text-slate-550 dark:text-slate-450 mb-6">When you place an order it will show up here.</p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-full bg-ink text-paper dark:bg-paper dark:text-ink px-5 py-2.5 text-sm font-medium"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <>
          {/* summary */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            {[
              { icon: Package, label: 'Total orders', value: stats.total },
              { icon: Truck, label: 'In progress', value: stats.active },
              { icon: Wallet, label: 'Total spent', value: formatPrice(stats.spent) },
            ].map((s) => (
              <div key={s.label} className="min-w-0 rounded-2xl border border-slate-150 dark:border-white/10 p-3 sm:p-4">
                <span className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-signal/10 text-signal flex items-center justify-center mb-2.5 sm:mb-3">
                  <s.icon size={14} />
                </span>
                <p className="font-mono text-[13px] sm:text-lg leading-tight truncate">{s.value}</p>
                <p className="text-[11px] sm:text-xs text-slate-550 dark:text-slate-450 mt-0.5 truncate">{s.label}</p>
              </div>
            ))}
          </div>

          {/* filters */}
          <div className="flex gap-2 overflow-x-auto pb-1 mb-6">
            {TABS.map((t) => {
              const count = orders.filter(t.match).length
              const on = tab === t.key
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium border transition-colors ${
                    on
                      ? 'bg-ink text-paper dark:bg-paper dark:text-ink border-transparent'
                      : 'border-slate-150 dark:border-white/15 text-slate-550 dark:text-slate-450 hover:border-signal'
                  }`}
                >
                  {t.label} <span className="opacity-60 ml-1">{count}</span>
                </button>
              )
            })}
          </div>

          {shown.length === 0 ? (
            <p className="text-sm text-slate-550 dark:text-slate-450 py-10 text-center">No {current.label.toLowerCase()} orders.</p>
          ) : (
            <div className="space-y-4">
              {shown.map((o, i) => {
                const st = STATUS[o.status] || STATUS.pending
                const Icon = st.icon
                const step = FLOW.indexOf(o.status)
                const pct = o.status === 'cancelled' ? 100 : ((step + 1) / FLOW.length) * 100
                const extra = o.items.length - 3

                return (
                  <motion.div
                    key={o._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 6) * 0.05 }}
                  >
                    <Link
                      to={`/orders/${o._id}`}
                      className="group block rounded-2xl border border-slate-150 dark:border-white/10 p-5 hover:border-signal hover:shadow-[0_12px_30px_-16px_rgba(46,92,255,0.4)] transition-all"
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <p className="font-mono text-sm">#{o.trackingId}</p>
                          <p className="text-xs text-slate-550 dark:text-slate-450 mt-1">
                            Placed {fmtDate(o.createdAt)} · {o.items.length} item{o.items.length > 1 ? 's' : ''}
                          </p>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full ${st.cls}`}>
                          <Icon size={13} /> {st.label}
                        </span>
                      </div>

                      {/* products */}
                      <div className="flex items-center gap-2.5 mt-5">
                        {o.items.slice(0, 3).map((it) => (
                          <span
                            key={it.product + it.name}
                            title={it.name}
                            className="h-14 w-14 rounded-xl overflow-hidden bg-slate-150/50 dark:bg-white/5 shrink-0"
                          >
                            {it.image && <img src={it.image} alt={it.name} className="h-full w-full object-cover" />}
                          </span>
                        ))}
                        {extra > 0 && (
                          <span className="h-14 w-14 rounded-xl bg-slate-150/50 dark:bg-white/5 flex items-center justify-center text-sm text-slate-550 dark:text-slate-450 shrink-0">
                            +{extra}
                          </span>
                        )}
                        <p className="text-sm text-slate-550 dark:text-slate-450 ml-1 line-clamp-2 min-w-0">
                          {o.items[0]?.name}
                          {o.items.length > 1 && ` and ${o.items.length - 1} more`}
                        </p>
                      </div>

                      {/* progress */}
                      <div className="mt-5">
                        <div className="h-1.5 rounded-full bg-slate-150/70 dark:bg-white/10 overflow-hidden">
                          <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-550 dark:text-slate-450">
                          <Banknote size={13} /> {PAYMENT[o.paymentMethod] || o.paymentMethod}
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="font-mono text-base">{formatPrice(o.totalPrice)}</span>
                          <span className="inline-flex items-center text-xs text-signal">
                            View <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
