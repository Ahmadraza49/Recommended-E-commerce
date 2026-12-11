import { useState } from 'react'
import { Undo2 } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'

export const RETURN_STATUS = {
  requested: { label: 'Return requested', tone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  approved: { label: 'Return approved', tone: 'bg-signal/10 text-signal' },
  rejected: { label: 'Return rejected', tone: 'bg-red-500/10 text-red-600 dark:text-red-400' },
  refunded: { label: 'Returned & refunded', tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
}

// Seller / admin side of a return: read the buyer's reason, then approve, reject or mark refunded
export default function ReturnPanel({ order, onUpdated }) {
  const rr = order.returnRequest
  const [rejecting, setRejecting] = useState(false)
  const [response, setResponse] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!rr) return null
  const info = RETURN_STATUS[rr.status]

  const act = async (action) => {
    setError('')
    setBusy(true)
    try {
      const { data } = await api.put(`/orders/${order._id}/return/resolve`, { action, response })
      onUpdated(data.data)
      setRejecting(false)
      setResponse('')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const btn = 'rounded-full px-3.5 py-1.5 text-xs font-medium disabled:opacity-60 transition-colors'

  return (
    <div className="w-full rounded-xl border border-slate-150 dark:border-white/10 bg-slate-150/20 dark:bg-white/[0.03] p-3.5 text-sm">
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <Undo2 size={14} className="text-signal" />
        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${info.tone}`}>{info.label}</span>
        <span className="text-xs text-slate-550 dark:text-slate-450">
          asked on {new Date(rr.requestedAt).toLocaleDateString()}
        </span>
      </div>
      <p><span className="text-slate-550 dark:text-slate-450">Reason:</span> {rr.reason}</p>
      {rr.note && <p className="mt-0.5"><span className="text-slate-550 dark:text-slate-450">Buyer note:</span> {rr.note}</p>}
      {rr.response && <p className="mt-0.5"><span className="text-slate-550 dark:text-slate-450">Your reply:</span> {rr.response}</p>}

      {rr.status === 'requested' &&
        (rejecting ? (
          <div className="mt-3 space-y-2">
            <textarea
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              rows={2}
              maxLength={300}
              placeholder="Tell the buyer why the return can't be accepted"
              className="w-full rounded-xl border border-slate-150 dark:border-white/15 bg-transparent px-3 py-2 text-base sm:text-sm outline-none focus-ring"
            />
            <div className="flex gap-2">
              <button onClick={() => act('reject')} disabled={busy || response.trim().length < 3} className={`${btn} bg-red-600 text-white`}>
                {busy ? 'Rejecting…' : 'Reject return'}
              </button>
              <button onClick={() => setRejecting(false)} className={`${btn} border border-slate-150 dark:border-white/15`}>Back</button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex gap-2 flex-wrap">
            <button onClick={() => act('approve')} disabled={busy} className={`${btn} bg-signal text-white`}>
              {busy ? 'Saving…' : 'Approve return'}
            </button>
            <button onClick={() => setRejecting(true)} className={`${btn} border border-slate-150 dark:border-white/15 hover:border-red-500/50 hover:text-red-600`}>
              Reject
            </button>
          </div>
        ))}

      {rr.status === 'approved' && (
        <div className="mt-3">
          <button onClick={() => act('refund')} disabled={busy} className={`${btn} bg-ink dark:bg-paper text-paper dark:text-ink`}>
            {busy ? 'Saving…' : 'Item received · mark refunded'}
          </button>
          <p className="text-xs text-slate-550 dark:text-slate-450 mt-1.5">
            Do this once the courier has brought the item back. Stock goes back on sale.
          </p>
        </div>
      )}

      {error && <p className="text-xs text-red-600 dark:text-red-400 mt-2">{error}</p>}
    </div>
  )
}
