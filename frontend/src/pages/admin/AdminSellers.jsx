import { useEffect, useState } from 'react'
import { ShieldCheck, Clock, Sparkles, AlertTriangle, Loader2 } from 'lucide-react'
import api from '../../lib/api'
import { useConfirm } from '../../components/ConfirmDialog'

export default function AdminSellers() {
  const [stores, setStores] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const confirm = useConfirm()
  const [checking, setChecking] = useState(null) // id of the store being AI-checked

  useEffect(() => {
    api
      .get('/admin/sellers')
      .then(({ data }) => setStores(Array.isArray(data.data) ? data.data : []))
      .catch((err) => setError(err.response?.data?.message || err.message || 'Could not load sellers'))
      .finally(() => setLoading(false))
  }, [])

  const verify = async (store) => {
    const ok = await confirm({
      title: `Verify "${store.name}"?`,
      message: 'The seller will be emailed and can start adding products.',
      confirmText: 'Verify',
    })
    if (!ok) return
    setNotice('')
    setActionError('')
    try {
      await api.put(`/admin/sellers/${store._id}/verify`)
      setStores((prev) => prev.map((s) => (s._id === store._id ? { ...s, isVerified: true } : s)))
      setNotice(`${store.name} is verified and the seller has been notified.`)
    } catch (err) {
      setActionError(err.response?.data?.message || 'Action failed')
    }
  }

  const aiCheck = async (store) => {
    setChecking(store._id)
    setActionError('')
    try {
      const { data } = await api.get(`/admin/sellers/${store._id}/ai-check`)
      setStores((prev) => prev.map((s) => (s._id === store._id ? { ...s, aiCheck: data.data } : s)))
    } catch (err) {
      setActionError(err.response?.data?.message || 'AI check failed')
    } finally {
      setChecking(null)
    }
  }

  // pending stores first
  const sorted = [...stores].sort((a, b) => Number(a.isVerified) - Number(b.isVerified))
  const pendingCount = stores.filter((s) => !s.isVerified).length

  return (
    <div>
      <div className="flex items-end justify-between flex-wrap gap-x-4 gap-y-1 mb-6 sm:mb-8">
        <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest">Sellers</h1>
        {!loading && !error && (
          <span className="text-sm text-slate-550 dark:text-slate-450">
            {pendingCount} pending · {stores.length - pendingCount} verified
          </span>
        )}
      </div>

      {loading && <p className="text-slate-550 dark:text-slate-450">Loading…</p>}
      {error && (
        <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
      )}
      {actionError && (
        <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 mb-4">{actionError}</p>
      )}
      {notice && (
        <p className="text-sm text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 mb-4">
          {notice}
        </p>
      )}

      {!loading && !error && (
        <div className="space-y-2">
          {sorted.map((s) => (
            <div key={s._id} className="border border-slate-150 dark:border-white/10 rounded-xl p-3">
              <div className="flex items-center gap-x-4 gap-y-2.5 flex-wrap">
                <div className="flex-1 min-w-[150px]">
                  <p className="text-sm font-medium truncate">{s.name}</p>
                  <p className="text-xs text-slate-550 dark:text-slate-450 truncate">{s.owner?.email}</p>
                </div>
                <span className="text-xs font-mono">★ {Number(s.rating || 0).toFixed(1)}</span>
                {s.isVerified ? (
                  <span className="flex items-center gap-1 text-xs text-emerald-600">
                    <ShieldCheck size={13} /> Verified
                  </span>
                ) : (
                  <>
                    <span className="flex items-center gap-1 text-xs text-amber-600">
                      <Clock size={13} /> Pending
                    </span>
                    <button
                      onClick={() => aiCheck(s)}
                      disabled={checking === s._id}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border border-signal/30 text-signal hover:bg-signal/10 transition-colors disabled:opacity-60"
                    >
                      {checking === s._id ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                      {s.aiCheck?.verdict ? 'Re-check' : 'AI check'}
                    </button>
                    <button
                      onClick={() => verify(s)}
                      className="text-xs px-3 py-1.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors"
                    >
                      Verify
                    </button>
                  </>
                )}
              </div>

              {!s.isVerified && s.aiCheck?.verdict && (
                <p
                  className={`flex items-start gap-1.5 text-xs mt-2.5 ${
                    s.aiCheck.verdict === 'review' ? 'text-amber-600' : 'text-emerald-600'
                  }`}
                >
                  {s.aiCheck.verdict === 'review' ? (
                    <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                  ) : (
                    <Sparkles size={13} className="mt-0.5 shrink-0" />
                  )}
                  <span>
                    <strong>{s.aiCheck.verdict === 'review' ? 'Worth a closer look:' : 'Looks fine:'}</strong>{' '}
                    {s.aiCheck.note}{' '}
                    <span className="opacity-60">(AI suggestion — your call)</span>
                  </span>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}