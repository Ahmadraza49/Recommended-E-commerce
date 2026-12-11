import { useEffect, useState } from 'react'
import api from '../../lib/api'
import { formatPrice } from '../../lib/format'
import ReturnPanel, { RETURN_STATUS } from '../../components/ReturnPanel'

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/admin/orders').then(({ data }) => { setOrders(data.data); setLoading(false) })
  }, [])

  return (
    <div>
      <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest mb-8">All orders</h1>
      {loading ? (
        <p className="text-slate-550 dark:text-slate-450">Loading…</p>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => (
            <div key={o._id} className="flex items-center gap-4 border border-slate-150 dark:border-white/10 rounded-xl p-3 flex-wrap">
              <span className="font-mono text-sm">#{o.trackingId}</span>
              <span className="text-sm text-slate-550 dark:text-slate-450 flex-1 min-w-[100px] truncate">{o.user?.email}</span>
              <span className="text-xs capitalize px-2 py-1 rounded-full bg-slate-150/50 dark:bg-white/5">{o.status.replace(/_/g, ' ')}</span>
              <span className="font-mono text-sm">{formatPrice(o.totalPrice)}</span>
              {o.returnRequest && (
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${RETURN_STATUS[o.returnRequest.status].tone}`}>
                  {RETURN_STATUS[o.returnRequest.status].label}
                </span>
              )}
              <ReturnPanel order={o} onUpdated={(upd) => setOrders((prev) => prev.map((x) => (x._id === upd._id ? { ...x, ...upd, user: x.user } : x)))} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
