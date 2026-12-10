import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Check } from 'lucide-react'
import api from '../lib/api'
import { formatPrice } from '../lib/format'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { flyToCart } from '../lib/flyToCart'

const priceOf = (p) => p.discountPrice || p.price

// "Frequently bought together": products that appear in the same orders as this one (Apriori rules).
// Only shown when at least 2 orders contain both products.
export default function FrequentlyBoughtTogether({ product }) {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { addToCart } = useCartStore()
  const [items, setItems] = useState([])
  const [skipped, setSkipped] = useState(new Set()) // ids the shopper un-ticked
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    setItems([])
    setSkipped(new Set())
    setMessage('')
    api
      .get(`/recommendations/product/${product._id}`, { params: { algo: 'apriori', limit: 2, minCount: 2 } })
      .then(({ data }) => !cancelled && setItems(data.data.items))
      .catch(() => !cancelled && setItems([]))
    return () => {
      cancelled = true
    }
  }, [product._id])

  if (!items.length) return null

  const toggle = (id) =>
    setSkipped((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const chosen = items.filter((i) => !skipped.has(i.product._id))
  const total = priceOf(product) + chosen.reduce((s, i) => s + priceOf(i.product), 0)

  const addAll = async (e) => {
    const btn = e.currentTarget
    if (!user) return navigate('/login', { state: { from: `/products/${product.slug}` } })
    setAdding(true)
    setMessage('')
    try {
      await addToCart(product._id, 1, product.colors?.[0] || '', product.sizes?.[0] || '')
      for (const i of chosen) await addToCart(i.product._id, 1, '', '')
      // each picture drops into the bag one after the other
      ;[product, ...chosen.map((i) => i.product)].forEach((p, n) =>
        setTimeout(() => flyToCart(btn, p.images?.[0]), n * 160)
      )
      setMessage(`Added ${chosen.length + 1} items to your cart`)
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not add everything to the cart')
    } finally {
      setAdding(false)
    }
  }

  return (
    <section className="mt-16">
      <h2 className="font-display font-semibold text-2xl tracking-tightest mb-6">Frequently bought together</h2>

      <div className="flex flex-wrap items-stretch gap-4 lg:gap-5">
        {/* this product (always included) */}
        <div className="w-36 sm:w-44">
          <div className="aspect-square rounded-2xl overflow-hidden bg-slate-150/40 dark:bg-white/5 border border-signal">
            {product.images?.[0] && <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />}
          </div>
          <p className="text-xs font-medium truncate mt-2">This item</p>
          <p className="font-mono text-xs mt-0.5">{formatPrice(priceOf(product))}</p>
        </div>

        {items.map(({ product: p, why }) => {
          const on = !skipped.has(p._id)
          return (
            <div key={p._id} className="flex items-center gap-4 lg:gap-5">
              <Plus size={18} className="text-slate-450 shrink-0" />
              <div className="w-36 sm:w-44">
                <div className="relative">
                  <Link to={`/products/${p.slug}`}>
                    <div
                      className={`aspect-square rounded-2xl overflow-hidden bg-slate-150/40 dark:bg-white/5 border ${
                        on ? 'border-signal' : 'border-slate-150 dark:border-white/10 opacity-50'
                      }`}
                    >
                      {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />}
                    </div>
                  </Link>
                  <button
                    onClick={() => toggle(p._id)}
                    aria-label={on ? 'Remove from the bundle' : 'Add to the bundle'}
                    className={`absolute top-2 right-2 h-6 w-6 rounded-full flex items-center justify-center border ${
                      on ? 'bg-signal border-signal text-white' : 'bg-paper dark:bg-ink border-slate-150 dark:border-white/20'
                    }`}
                  >
                    {on && <Check size={13} />}
                  </button>
                </div>
                <p className="text-xs font-medium truncate mt-2">{p.name}</p>
                <p className="font-mono text-xs mt-0.5">{formatPrice(priceOf(p))}</p>
                <p className="text-[11px] text-slate-450 mt-1 leading-snug">{why}</p>
              </div>
            </div>
          )
        })}

        {/* total + button */}
        <div className="rounded-2xl border border-slate-150 dark:border-white/10 p-5 min-w-[220px] flex flex-col justify-center">
          <p className="text-xs text-slate-450">Total for {chosen.length + 1} items</p>
          <p className="font-mono text-xl mt-1">{formatPrice(total)}</p>
          <button
            onClick={addAll}
            disabled={adding}
            className="mt-4 px-5 py-2.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
          >
            {adding ? 'Adding…' : `Add ${chosen.length + 1} items to cart`}
          </button>
          {message && <p className="text-xs text-slate-550 dark:text-slate-450 mt-3">{message}</p>}
        </div>
      </div>
    </section>
  )
}