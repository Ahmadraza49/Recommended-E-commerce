import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell,
} from 'recharts'
import { Users, Store, Package, ShoppingCart, UserPlus, Crown } from 'lucide-react'
import api from '../../lib/api'
import { formatPrice } from '../../lib/format'
import { CountUp, Pulse, KpiCard, Panel, GrowBar, stagger, fadeUp } from '../../components/dashboard/DashKit'

const STATUS_COLORS = {
  pending: '#f59e0b',
  confirmed: '#2E5CFF',
  shipped: '#7C9CFF',
  delivered: '#22c55e',
  cancelled: '#ef4444',
}
const CATEGORY_COLORS = ['#2E5CFF', '#7C9CFF', '#22c55e', '#f59e0b', '#a855f7', '#ef4444', '#06b6d4', '#ec4899']

// panel that also staggers the rows inside it
const listPanel = {
  hidden: { opacity: 0, y: 18, filter: 'blur(6px)' },
  show: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1], staggerChildren: 0.05, delayChildren: 0.25 },
  },
}
const rowVariant = {
  hidden: { opacity: 0, x: -16 },
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
}

export default function AdminOverview() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/admin/overview').then(({ data }) => setStats(data.data))
  }, [])

  const revenueTrend = useMemo(() => {
    if (!stats) return []
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (13 - i))
      return { key: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }), revenue: 0 }
    })
    const byDay = Object.fromEntries(days.map((d) => [d.key, d]))
    stats.revenueTrend.forEach((r) => {
      if (byDay[r.date]) byDay[r.date].revenue = r.revenue
    })
    return days
  }, [stats])

  if (!stats) return <p className="text-slate-550 dark:text-slate-450">Loading…</p>

  const storeSales = stats.storeSales || []
  const maxSales = Math.max(...storeSales.map((s) => s.sales), 1)
  const money = (v) => formatPrice(Math.round(v))

  return (
    <motion.div variants={stagger(0.09)} initial="hidden" animate="show">
      {/* Hero */}
      <motion.div
        variants={fadeUp}
        className="relative overflow-hidden rounded-3xl p-7 sm:p-10 mb-6 text-white bg-gradient-to-br from-ink via-[#101428] to-signal-dim"
      >
        <motion.div
          className="absolute -top-24 -right-10 h-80 w-80 rounded-full bg-signal/40 blur-3xl"
          animate={{ x: [0, 28, 0], y: [0, 18, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-purple-500/25 blur-3xl"
          animate={{ x: [0, -32, 0], y: [0, -14, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="relative">
          <div className="flex items-center gap-2 text-xs text-white/70">
            <Pulse /> Live platform overview
          </div>
          <p className="mt-6 text-sm text-white/60">Total revenue</p>
          <p className="font-display font-semibold text-4xl sm:text-6xl tracking-tightest mt-1">
            <CountUp value={stats.totalRevenue} format={money} duration={1.8} />
          </p>
          <div className="flex flex-wrap gap-2.5 mt-7">
            {[
              { label: 'orders', value: stats.totalOrders },
              { label: 'buyers', value: stats.totalBuyers },
              { label: 'sellers', value: stats.totalSellers },
            ].map((c) => (
              <span key={c.label} className="rounded-full bg-white/10 backdrop-blur px-3.5 py-1.5 text-sm">
                <span className="font-mono"><CountUp value={c.value} /></span>{' '}
                <span className="text-white/60">{c.label}</span>
              </span>
            ))}
          </div>
        </div>
      </motion.div>

      {/* KPIs */}
      <motion.div variants={stagger(0.07)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <KpiCard icon={Users} label="Buyers" value={stats.totalBuyers} tone="blue" />
        <KpiCard icon={UserPlus} label="New users (7d)" value={stats.newUsers7d} tone="rose" />
        <KpiCard icon={Store} label="Sellers" value={stats.totalSellers} tone="purple" />
        <KpiCard icon={Package} label="Products" value={stats.totalProducts} tone="emerald" />
        <KpiCard icon={ShoppingCart} label="Orders" value={stats.totalOrders} tone="amber" />
      </motion.div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Panel className="lg:col-span-2">
          <p className="text-sm font-medium mb-4">Platform revenue — last 14 days</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueTrend}>
              <defs>
                <linearGradient id="adminRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2E5CFF" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#2E5CFF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-slate-150 dark:text-white/10" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip formatter={(v) => formatPrice(v)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Area type="monotone" dataKey="revenue" stroke="#2E5CFF" strokeWidth={2.5} fill="url(#adminRevenue)" animationDuration={1800} />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <p className="text-sm font-medium mb-4">Orders by status</p>
          {stats.statusBreakdown.length === 0 ? (
            <p className="text-sm text-slate-550 dark:text-slate-450">No orders yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie
                  data={stats.statusBreakdown} dataKey="count" nameKey="status"
                  innerRadius={42} outerRadius={72} paddingAngle={3} animationDuration={1500}
                >
                  {stats.statusBreakdown.map((s) => (
                    <Cell key={s.status} fill={STATUS_COLORS[s.status] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-2">
            {stats.statusBreakdown.map((s) => (
              <span key={s.status} className="flex items-center gap-1.5 text-xs text-slate-550 dark:text-slate-450 capitalize">
                <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[s.status] || '#94a3b8' }} />
                {s.status} ({s.count})
              </span>
            ))}
          </div>
        </Panel>
      </div>

      <Panel className="mb-6">
        <p className="text-sm font-medium mb-4">Products by category</p>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={stats.categoryBreakdown} layout="vertical" margin={{ left: 24 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="currentColor" className="text-slate-150 dark:text-white/10" />
            <XAxis type="number" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="category" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={130} />
            <Tooltip cursor={{ fill: 'rgba(46,92,255,0.06)' }} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
            <Bar dataKey="count" radius={[0, 6, 6, 0]} animationDuration={1500}>
              {stats.categoryBreakdown.map((c, i) => (
                <Cell key={c.category} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      {/* Sales by store */}
      <Panel variants={listPanel}>
        <p className="text-sm font-medium mb-4">Sales by store</p>
        {storeSales.length === 0 ? (
          <p className="text-sm text-slate-550 dark:text-slate-450">No stores yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-550 dark:text-slate-450">
                  <th className="pb-3 font-medium">Store</th>
                  <th className="pb-3 font-medium text-right">Products</th>
                  <th className="pb-3 font-medium text-right">Orders</th>
                  <th className="pb-3 font-medium text-right">Units</th>
                  <th className="pb-3 font-medium text-right">Followers</th>
                  <th className="pb-3 font-medium text-right">Sales</th>
                </tr>
              </thead>
              <tbody>
                {storeSales.map((s, i) => (
                  <motion.tr
                    key={s._id}
                    variants={rowVariant}
                    className="border-t border-slate-150 dark:border-white/10 hover:bg-slate-150/30 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 pr-4 min-w-[200px]">
                      <div className="flex items-center gap-2">
                        {i === 0 && s.sales > 0 ? (
                          <Crown size={14} className="text-amber-500 shrink-0" />
                        ) : (
                          <span className="w-3.5 text-[10px] font-mono text-slate-450 shrink-0">{i + 1}</span>
                        )}
                        <Link to={`/stores/${s.slug}`} className="font-medium hover:text-signal">{s.name}</Link>
                      </div>
                      <div className="mt-2 ml-5">
                        <GrowBar pct={(s.sales / maxSales) * 100} delay={0.5 + i * 0.05} />
                      </div>
                    </td>
                    <td className="py-3 text-right font-mono">{s.products}</td>
                    <td className="py-3 text-right font-mono">{s.orders}</td>
                    <td className="py-3 text-right font-mono">{s.units}</td>
                    <td className="py-3 text-right font-mono">{s.followers}</td>
                    <td className="py-3 text-right font-mono">{formatPrice(s.sales)}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </motion.div>
  )
}