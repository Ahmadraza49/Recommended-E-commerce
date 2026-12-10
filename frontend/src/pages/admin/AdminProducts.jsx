import { useEffect, useState } from 'react'
import { Trash2, Search, Pencil, X, Eye } from 'lucide-react'
import api from '../../lib/api'
import { formatPrice } from '../../lib/format'
import { useConfirm } from '../../components/ConfirmDialog'

export default function AdminProducts() {
  const confirm = useConfirm()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [editing, setEditing] = useState(null) // product being quick-edited
  const [form, setForm] = useState({ price: '', stockQuantity: '' })
  const [saving, setSaving] = useState(false)

  const load = (q = '') => {
    setLoading(true)
    api.get('/admin/products', { params: q ? { keyword: q } : {} }).then(({ data }) => {
      setProducts(data.data)
      setLoading(false)
    })
  }

  useEffect(() => load(), [])

  const handleSearch = (e) => {
    e.preventDefault()
    load(keyword)
  }

  const handleToggleStatus = async (p) => {
    const nextStatus = p.status === 'active' ? 'inactive' : 'active'
    await api.put(`/admin/products/${p._id}/status`, { status: nextStatus })
    setProducts((prev) => prev.map((x) => (x._id === p._id ? { ...x, status: nextStatus } : x)))
  }

  const handleDelete = async (p) => {
    const ok = await confirm({
      title: 'Remove this product?',
      message: `"${p.name}" will be taken off the marketplace.`,
      confirmText: 'Remove',
      danger: true,
    })
    if (!ok) return
    await api.delete(`/products/${p._id}`)
    setProducts((prev) => prev.filter((x) => x._id !== p._id))
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({ price: p.price, stockQuantity: p.stockQuantity })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put(`/products/${editing._id}`, {
        price: Number(form.price),
        stockQuantity: Number(form.stockQuantity),
      })
      setProducts((prev) =>
        prev.map((p) => (p._id === editing._id ? { ...p, price: Number(form.price), stockQuantity: Number(form.stockQuantity) } : p))
      )
      setEditing(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap mb-6 sm:mb-8 gap-3 sm:gap-4">
        <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest">Products</h1>
        <form onSubmit={handleSearch} className="relative w-full sm:max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-450" />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search products…"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring"
          />
        </form>
      </div>

      {loading ? (
        <p className="text-slate-550 dark:text-slate-450">Loading…</p>
      ) : products.length === 0 ? (
        <p className="text-slate-550 dark:text-slate-450">No products found.</p>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <div key={p._id} className="flex items-center gap-x-3 sm:gap-x-4 gap-y-2.5 border border-slate-150 dark:border-white/10 rounded-xl p-3 flex-wrap sm:flex-nowrap">
              <img src={p.images?.[0]} alt={p.name} className="h-12 w-12 rounded-lg object-cover bg-slate-150/40 shrink-0" />
              <div className="flex-1 min-w-[140px] sm:min-w-0">
                <p className="text-sm font-medium truncate">{p.name}</p>
                <p className="text-xs text-slate-550 dark:text-slate-450 truncate">
                  {p.store?.name || 'Unknown store'} · {p.seller?.email}
                </p>
              </div>
              <span className="font-mono text-sm sm:inline shrink-0">{formatPrice(p.discountPrice || p.price)}</span>
              <span className="flex items-center gap-1 text-xs text-slate-550 dark:text-slate-450 shrink-0" title="Product views">
                <Eye size={13} /> {p.views || 0}
              </span>
              <span className={`text-xs shrink-0 ${p.stockQuantity < 5 ? 'text-red-500' : 'text-slate-450'}`}>
                {p.stockQuantity} in stock
              </span>
              <button
                onClick={() => handleToggleStatus(p)}
                className={`text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${
                  p.status === 'active' ? 'bg-signal/10 text-signal' : 'bg-slate-150/50 dark:bg-white/5 text-slate-450'
                }`}
              >
                {p.status === 'active' ? 'Active' : 'Inactive'}
              </button>
              <span className="flex items-center ml-auto sm:ml-0 shrink-0">
                <button onClick={() => openEdit(p)} aria-label="Edit product" className="text-slate-450 hover:text-signal p-2">
                  <Pencil size={16} />
                </button>
                <button onClick={() => handleDelete(p)} aria-label="Delete product" className="text-slate-450 hover:text-red-500 p-2">
                  <Trash2 size={16} />
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm flex items-center justify-center z-50 px-6" onClick={() => setEditing(null)}>
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="bg-paper dark:bg-ink-surface border border-slate-150 dark:border-white/10 rounded-2xl p-6 w-full max-w-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Edit {editing.name}</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-450 hover:text-red-500">
                <X size={16} />
              </button>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1.5">Price (Rs.)</label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring"
              />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1.5">Stock quantity</label>
              <input
                type="number"
                value={form.stockQuantity}
                onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring"
              />
            </div>
            <button type="submit" disabled={saving} className="w-full py-3 rounded-xl bg-signal text-white text-sm font-medium disabled:opacity-60">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
