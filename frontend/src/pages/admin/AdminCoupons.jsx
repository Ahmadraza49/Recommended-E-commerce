import { useEffect, useState } from 'react'
import { Trash2, Plus, X, Tag } from 'lucide-react'
import api from '../../lib/api'
import { useConfirm } from '../../components/ConfirmDialog'

const emptyForm = {
  code: '', discountType: 'percentage', discountValue: '', minOrderAmount: '', expiresAt: '', usageLimit: '',
}

export default function AdminCoupons() {
  const confirm = useConfirm()
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = () =>
    api
      .get('/coupons')
      .then(({ data }) => setCoupons(data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  // braces matter: an effect must not return the promise load() gives back
  useEffect(() => { load() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api.post('/coupons', {
        code: form.code,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        expiresAt: form.expiresAt,
        usageLimit: Number(form.usageLimit) || 100,
      })
      setForm(emptyForm)
      setShowForm(false)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create coupon')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (c) => {
    await api.put(`/coupons/${c._id}`, { isActive: !c.isActive })
    load()
  }

  const handleDelete = async (c) => {
    const ok = await confirm({
      title: 'Delete this coupon?',
      message: `${c.code} will stop working for everyone.`,
      confirmText: 'Delete',
      danger: true,
    })
    if (!ok) return
    await api.delete(`/coupons/${c._id}`)
    setCoupons((prev) => prev.filter((x) => x._id !== c._id))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest">Coupons</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors"
        >
          {showForm ? <X size={15} /> : <Plus size={15} />} {showForm ? 'Cancel' : 'New coupon'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="border border-slate-150 dark:border-white/10 rounded-2xl p-6 mb-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="text-xs font-medium block mb-1.5">Code</label>
            <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="APEX20" className="w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Discount type</label>
            <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring">
              <option value="percentage">Percentage (%)</option>
              <option value="flat">Flat (Rs.)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Discount value</label>
            <input required type="number" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
              placeholder="20" className="w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Min order amount</label>
            <input type="number" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
              placeholder="0" className="w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Expires at</label>
            <input required type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Usage limit</label>
            <input type="number" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
              placeholder="100" className="w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring" />
          </div>
          {error && <p className="sm:col-span-3 text-sm text-red-500">{error}</p>}
          <button type="submit" disabled={saving} className="sm:col-span-3 py-3 rounded-xl bg-signal text-white text-sm font-medium disabled:opacity-60">
            {saving ? 'Creating…' : 'Create coupon'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-slate-550 dark:text-slate-450">Loading…</p>
      ) : coupons.length === 0 ? (
        <p className="text-slate-550 dark:text-slate-450">No coupons yet — create one above.</p>
      ) : (
        <div className="space-y-2">
          {coupons.map((c) => (
            <div key={c._id} className="flex items-center gap-x-4 gap-y-2 border border-slate-150 dark:border-white/10 rounded-xl p-3 flex-wrap sm:flex-nowrap">
              <div className="flex items-center gap-2 sm:w-28 shrink-0 mr-auto sm:mr-0">
                <Tag size={14} className="text-signal" />
                <span className="font-mono text-sm font-medium">{c.code}</span>
              </div>
              {/* on phones the details drop to their own line under the code */}
              <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1 text-sm text-slate-550 dark:text-slate-450">
                {c.discountType === 'percentage' ? `${c.discountValue}% off` : `Rs. ${c.discountValue} off`}
                {c.minOrderAmount > 0 && ` · min Rs. ${c.minOrderAmount}`}
                {' · '}{c.usedCount}/{c.usageLimit} used
                {' · expires '}{new Date(c.expiresAt).toLocaleDateString()}
                {Array.isArray(c.usedBy) && c.usedBy.filter(Boolean).length > 0 && (
                  <details className="mt-1.5">
                    <summary className="cursor-pointer text-xs text-signal">Used by {c.usedBy.filter(Boolean).length}</summary>
                    <ul className="mt-1 space-y-0.5 text-xs">
                      {c.usedBy.filter(Boolean).map((u, idx) => (
                        <li key={u?._id || idx}>{u?.name ? `${u.name} · ${u.email}` : 'A buyer'}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              <button
                onClick={() => handleToggle(c)}
                className={`text-xs font-medium px-2.5 py-1 rounded-full ${c.isActive ? 'bg-signal/10 text-signal' : 'bg-slate-150/50 dark:bg-white/5 text-slate-450'}`}
              >
                {c.isActive ? 'Active' : 'Disabled'}
              </button>
              <button onClick={() => handleDelete(c)} aria-label="Delete coupon" className="text-slate-450 hover:text-red-500 p-1.5">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
