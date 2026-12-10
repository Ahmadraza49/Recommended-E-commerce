import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Sparkles, Loader2, X } from 'lucide-react'
import api from '../../lib/api'
import { CATEGORY_NAMES } from '../../lib/categories'

const CATEGORIES = CATEGORY_NAMES
const EMPTY = {
  name: '', description: '', brand: '', category: 'Electronics',
  price: '', discountPrice: '', stockQuantity: '', images: '', tags: [],
}

const inputCls =
  'w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm'

export default function SellerProductForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    api.get(`/products/mine`).then(({ data }) => {
      const p = data.data.find((x) => x._id === id)
      if (p) {
        setForm({
          name: p.name, description: p.description, brand: p.brand, category: p.category,
          price: p.price, discountPrice: p.discountPrice || '', stockQuantity: p.stockQuantity,
          images: p.images.join(', '), tags: p.tags || [],
        })
      }
    })
  }, [id])

  const writeWithAI = async () => {
    if (form.name.trim().length < 3) {
      setError('Enter the product name first, then the AI can write the listing')
      return
    }
    setError('')
    setAiLoading(true)
    try {
      const { data } = await api.post('/ai/product-copy', { name: form.name.trim(), brand: form.brand })
      const r = data.data
      setForm((f) => ({
        ...f,
        description: r.description,
        tags: r.tags?.length ? r.tags : f.tags,
        category: r.category || f.category,
      }))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not write the listing')
    } finally {
      setAiLoading(false)
    }
  }

  const removeTag = (t) => setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        discountPrice: form.discountPrice ? Number(form.discountPrice) : 0,
        stockQuantity: Number(form.stockQuantity),
        images: form.images.split(',').map((s) => s.trim()).filter(Boolean),
      }
      if (isEdit) await api.put(`/products/${id}`, payload)
      else await api.post('/products', payload)
      navigate('/seller/products')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save product')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest mb-8">
        {isEdit ? 'Edit product' : 'Add product'}
      </h1>

      <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
        {error && (
          <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
        )}

        <div>
          <label className="text-sm font-medium block mb-1.5">Product name</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm font-medium">Description</label>
            <button
              type="button"
              onClick={writeWithAI}
              disabled={aiLoading}
              className="flex items-center gap-1.5 text-xs text-signal hover:underline disabled:opacity-60"
            >
              {aiLoading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              {aiLoading ? 'Writing…' : form.description ? 'Rewrite with AI' : 'Write with AI'}
            </button>
          </div>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={`${inputCls} resize-none`}
          />
          {form.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-xs text-slate-450 mr-1">Search tags:</span>
              {form.tags.map((t) => (
                <span
                  key={t}
                  className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-signal/10 text-signal"
                >
                  {t}
                  <button type="button" onClick={() => removeTag(t)} aria-label={`Remove ${t}`}>
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1.5">Brand</label>
            <input
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className={inputCls}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="text-ink">{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1.5">Price (Rs)</label>
            <input
              required
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Discount price</label>
            <input
              type="number"
              value={form.discountPrice}
              onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Stock qty</label>
            <input
              required
              type="number"
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1.5">Image URLs (comma-separated)</label>
          <textarea
            required
            rows={2}
            value={form.images}
            onChange={(e) => setForm({ ...form, images: e.target.value })}
            placeholder="https://…, https://…"
            className={`${inputCls} resize-none`}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
        >
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add product'}
        </button>
      </form>
    </div>
  )
}