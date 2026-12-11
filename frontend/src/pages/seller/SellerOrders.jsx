import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../../lib/api'
import { formatPrice } from '../../lib/format'
import ReturnPanel, { RETURN_STATUS } from '../../components/ReturnPanel'

const FLOW = ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered']

// Mirrors the backend rules: sellers only move forward, and can cancel only before shipping
const allowedStatuses = (current) => {
  if (current === 'cancelled') return ['cancelled']
  const next = FLOW.slice(FLOW.indexOf(current))
  return ['pending', 'confirmed'].includes(current) ? [...next, 'cancelled'] : next
}

export default function SellerOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    api.get('/orders/seller').then(({ data }) => {
      setOrders(data.data)
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const updateStatus = async (orderId, status) => {
    setError('')
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { status })
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, ...data.data } : o)))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div>
      <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest mb-8">Orders</h1>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-slate-550 dark:text-slate-450">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="text-slate-550 dark:text-slate-450">No orders yet.</p>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => (
            <div key={o._id} className="flex items-center gap-x-4 gap-y-2.5 border border-slate-150 dark:border-white/10 rounded-xl p-4 flex-wrap">
              <span className="font-mono text-sm break-all">#{o.trackingId}</span>
              <span className="text-sm text-slate-550 dark:text-slate-450 sm:flex-1 sm:min-w-[80px] ml-auto sm:ml-0">
                {new Date(o.createdAt).toLocaleDateString()}
              </span>
              <span className="font-mono text-sm">{formatPrice(o.totalPrice)}</span>
              <select
                value={o.status}
                disabled={o.status === 'cancelled' || o.status === 'delivered'}
                onChange={(e) => updateStatus(o._id, e.target.value)}
                className="text-sm rounded-full border border-slate-150 dark:border-white/15 bg-transparent px-3 py-1.5 focus-ring outline-none capitalize"
              >
                {allowedStatuses(o.status).map((s) => (
                  <option key={s} value={s} className="text-ink capitalize">{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
              {o.returnRequest && (
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${RETURN_STATUS[o.returnRequest.status].tone}`}>
                  {RETURN_STATUS[o.returnRequest.status].label}
                </span>
              )}
              <ReturnPanel order={o} onUpdated={(upd) => setOrders((prev) => prev.map((x) => (x._id === upd._id ? { ...x, ...upd } : x)))} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
