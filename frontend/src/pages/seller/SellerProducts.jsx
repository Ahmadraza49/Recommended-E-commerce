import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Trash2, Pencil, Eye } from 'lucide-react'
import api from '../../lib/api'
import { formatPrice } from '../../lib/format'
import { useConfirm } from '../../components/ConfirmDialog'

export default function SellerProducts() {
  const confirm = useConfirm()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    api.get('/products/mine').then(({ data }) => {
      setProducts(data.data)
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (p) => {
    const ok = await confirm({
      title: 'Delete this product?',
      message: `"${p.name}" will be removed from your store.`,
      confirmText: 'Delete',
      danger: true,
    })
    if (!ok) return
    await api.delete(`/products/${p._id}`)
    setProducts((prev) => prev.filter((x) => x._id !== p._id))
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-6 sm:mb-8">
        <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest">Products</h1>
        <Link
          to="/seller/products/new"
          className="shrink-0 flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors"
        >
          <Plus size={15} /> Add product
        </Link>
      </div>

      {loading ? (
        <p className="text-slate-550 dark:text-slate-450">Loading…</p>
      ) : products.length === 0 ? (
        <p className="text-slate-550 dark:text-slate-450">No products yet — add your first one.</p>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <div key={p._id} className="border border-slate-150 dark:border-white/10 rounded-xl p-3">
              <div className="flex items-center gap-3 sm:gap-4">
                <img src={p.images?.[0]} alt={p.name} className="h-12 w-12 rounded-lg object-cover bg-slate-150/40 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="text-xs text-slate-550 dark:text-slate-450 truncate">{p.category} · {p.stockQuantity} in stock</p>
                  {/* on phones the numbers sit under the name instead of squeezing the row */}
                  <p className="sm:hidden flex items-center gap-3 mt-1 text-xs text-slate-550 dark:text-slate-450">
                    <span className="font-mono text-ink dark:text-paper">{formatPrice(p.discountPrice || p.price)}</span>
                    <span className="flex items-center gap-1"><Eye size={12} /> {p.views || 0}</span>
                  </p>
                </div>
                <span className="hidden sm:flex items-center gap-1 text-xs text-slate-550 dark:text-slate-450 shrink-0" title="Product views">
                  <Eye size={13} /> {p.views || 0}
                </span>
                <span className="hidden sm:inline font-mono text-sm shrink-0">{formatPrice(p.discountPrice || p.price)}</span>
                <Link to={`/seller/products/${p._id}/edit`} aria-label="Edit product" className="text-slate-450 hover:text-signal p-2 shrink-0">
                  <Pencil size={16} />
                </Link>
                <button onClick={() => handleDelete(p)} aria-label="Delete product" className="text-slate-450 hover:text-red-500 p-2 shrink-0">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
