import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell,
} from 'recharts'
import { Eye, Package, ShoppingCart, Wallet, AlertTriangle, ArrowUpRight, Plus, CheckCircle2 } from 'lucide-react'
import api from '../../lib/api'
import { formatPrice } from '../../lib/format'
import { useAuthStore } from '../../store/authStore'
import {
  KpiCard, Panel, GrowBar, Ring, CountUp, stagger, fadeUp, slideIn, slideInRight,
} from '../../components/dashboard/DashKit'

const STATUS_COLORS = {
  pending: '#f59e0b',
  confirmed: '#2E5CFF',
  shipped: '#7C9CFF',
  delivered: '#22c55e',
  cancelled: '#ef4444',
}

// panel that staggers the rows inside it (sellers get a springy slide, admin gets a fade)
const listPanel = {
  hidden: { opacity: 0, x: 24 },
  show: {
    opacity: 1, x: 0,
    transition: { type: 'spring', stiffness: 130, damping: 18, staggerChildren: 0.07, delayChildren: 0.2 },
  },
}

export default function SellerOverview() {
  const { user } = useAuthStore()
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/products/mine'), api.get('/orders/seller')]).then(([p, o]) => {
      setProducts(p.data.data)
      setOrders(o.data.data)
      setLoading(false)
    })
  }, [])

  const revenue = useMemo(
    () =>
      orders
        .filter((o) => o.paymentStatus === 'paid')
        .reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.price * i.quantity, 0), 0),
    [orders]
  )
  const lowStock = products.filter((p) => p.stockQuantity < 5)
  const totalViews = products.reduce((s, p) => s + (p.views || 0), 0)

  // revenue trend over the last 14 days (fills gaps with 0 so the chart isn't jumpy)
  const revenueTrend = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (13 - i))
      return { key: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }), revenue: 0 }
    })
    const byDay = Object.fromEntries(days.map((d) => [d.key, d]))
    orders.forEach((o) => {
      const key = new Date(o.createdAt).toISOString().slice(0, 10)
      if (byDay[key] && o.paymentStatus === 'paid') {
        byDay[key].revenue += o.items.reduce((s, i) => s + i.price * i.quantity, 0)
      }
    })
    return days
  }, [orders])

  const statusBreakdown = useMemo(() => {
    const counts = {}
    orders.forEach((o) => { counts[o.status] = (counts[o.status] || 0) + 1 })
    return Object.entries(counts).map(([status, count]) => ({ status, count }))
  }, [orders])

  const topProducts = useMemo(
    () => [...products].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5),
    [products]
  )

  if (loading) return <p className="text-slate-550 dark:text-slate-450">Loading…</p>

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const storeName = user?.store?.name || user?.name || 'seller'

  const delivered = orders.filter((o) => o.status === 'delivered').length
  const deliveredPct = orders.length ? Math.round((delivered / orders.length) * 100) : 0
  const maxViews = Math.max(...topProducts.map((p) => p.views || 0), 1)

  return (
    <motion.div variants={stagger(0.08)} initial="hidden" animate="show">
      {/* Greeting */}
      <motion.div variants={slideIn} className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-sm text-slate-550 dark:text-slate-450">{greeting} 👋</p>
          <h1 className="font-display font-semibold text-2xl sm:text-4xl tracking-tightest mt-1">
            <span className="bg-gradient-to-r from-signal to-emerald-500 bg-clip-text text-transparent">{storeName}</span>
          </h1>
          <p className="text-sm text-slate-550 dark:text-slate-450 mt-2">Here's how your store is doing.</p>
        </div>
        <Link
          to="/seller/products/new"
          className="group relative overflow-hidden flex items-center gap-2 px-5 py-2.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium"
        >
          <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <Plus size={15} className="relative" /> <span className="relative">Add product</span>
        </Link>
      </motion.div>

      {lowStock.length > 0 && (
        <motion.div
          variants={slideIn}
          className="flex items-center gap-2.5 mb-6 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-sm text-amber-600 dark:text-amber-400"
        >
          <AlertTriangle size={15} />
          {lowStock.length} product{lowStock.length > 1 ? 's are' : ' is'} running low on stock.
          <Link to="/seller/products" className="ml-auto text-xs underline">Review</Link>
        </motion.div>
      )}

      {/* Fulfilment ring + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Panel variants={slideIn} className="flex items-center gap-5">
          <Ring percent={deliveredPct} color="#22c55e">
            <span className="font-mono text-xl"><CountUp value={deliveredPct} />%</span>
          </Ring>
          <div>
            <p className="text-sm font-medium flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-emerald-500" /> Delivered
            </p>
            <p className="text-xs text-slate-550 dark:text-slate-450 mt-1">
              {delivered} of {orders.length} order{orders.length === 1 ? '' : 's'} fulfilled
            </p>
          </div>
        </Panel>

        <motion.div variants={stagger(0.08)} className="lg:col-span-2 grid grid-cols-2 gap-4">
          <KpiCard variants={slideInRight} icon={Package} label="Products" value={products.length} tone="blue" />
          <KpiCard variants={slideInRight} icon={ShoppingCart} label="Orders" value={orders.length} tone="emerald" />
          <KpiCard
            variants={slideInRight} icon={Wallet} label="Revenue" value={revenue} tone="amber"
            format={(v) => formatPrice(Math.round(v))}
          />
          <KpiCard variants={slideInRight} icon={Eye} label="Total views" value={totalViews} tone="purple" />
        </motion.div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Panel className="lg:col-span-2" variants={fadeUp}>
          <p className="text-sm font-medium mb-4">Revenue — last 14 days</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueTrend}>
              <defs>
                <linearGradient id="sellerRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-slate-150 dark:text-white/10" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip
                formatter={(v) => formatPrice(v)}
                contentStyle={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.08)', fontSize: 12 }}
              />
              <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fill="url(#sellerRevenue)" animationDuration={1800} />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel variants={fadeUp}>
          <p className="text-sm font-medium mb-4">Orders by status</p>
          {statusBreakdown.length === 0 ? (
            <p className="text-sm text-slate-550 dark:text-slate-450">No orders yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusBreakdown} dataKey="count" nameKey="status" innerRadius={45} outerRadius={75} paddingAngle={3} animationDuration={1500}>
                  {statusBreakdown.map((s) => (
                    <Cell key={s.status} fill={STATUS_COLORS[s.status] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-2">
            {statusBreakdown.map((s) => (
              <span key={s.status} className="flex items-center gap-1.5 text-xs text-slate-550 dark:text-slate-450 capitalize">
                <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[s.status] || '#94a3b8' }} />
                {s.status} ({s.count})
              </span>
            ))}
          </div>
        </Panel>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel variants={listPanel}>
          <p className="text-sm font-medium mb-4">Most viewed products</p>
          {topProducts.length === 0 ? (
            <p className="text-sm text-slate-550 dark:text-slate-450">No products yet.</p>
          ) : (
            <div className="space-y-4">
              {topProducts.map((p, i) => (
                <motion.div key={p._id} variants={slideIn}>
                  <Link to={`/seller/products/${p._id}/edit`} className="flex items-center gap-3 group">
                    <img src={p.images?.[0]} alt={p.name} className="h-10 w-10 rounded-lg object-cover bg-slate-150/40 shrink-0 group-hover:scale-105 transition-transform" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <span className="text-sm truncate group-hover:text-signal transition-colors">{p.name}</span>
                        <span className="flex items-center gap-1 text-xs text-slate-550 dark:text-slate-450 shrink-0">
                          <Eye size={12} /> {p.views || 0}
                        </span>
                      </div>
                      <GrowBar pct={((p.views || 0) / maxViews) * 100} color="#10b981" delay={0.6 + i * 0.08} />
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </Panel>

        <Panel variants={listPanel}>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium">Recent orders</p>
            <Link to="/seller/orders" className="flex items-center gap-1 text-xs text-signal hover:underline">
              View all <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="space-y-1">
            {orders.slice(0, 5).map((o) => {
              const c = STATUS_COLORS[o.status] || '#94a3b8'
              return (
                <motion.div
                  key={o._id}
                  variants={slideIn}
                  className="flex justify-between items-center text-sm py-2 px-2 -mx-2 rounded-lg hover:bg-slate-150/30 dark:hover:bg-white/[0.04] transition-colors"
                >
                  <span className="font-mono text-xs">#{o.trackingId}</span>
                  <span
                    className="capitalize text-xs px-2.5 py-1 rounded-full"
                    style={{ background: `${c}1f`, color: c }}
                  >
                    {o.status.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono">{formatPrice(o.totalPrice)}</span>
                </motion.div>
              )
            })}
            {orders.length === 0 && <p className="text-sm text-slate-550 dark:text-slate-450">No orders yet.</p>}
          </div>
        </Panel>
      </div>
    </motion.div>
  )
}