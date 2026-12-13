import { useEffect, useState, useCallback } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, Star, SlidersHorizontal, X } from 'lucide-react'
import api from '../lib/api'
import { formatPrice } from '../lib/format'
import { useWishlistStore } from '../store/wishlistStore'
import { useAuthStore } from '../store/authStore'
import { CATEGORY_NAMES } from '../lib/categories'
import QuickView from '../components/QuickView'

const CATEGORIES = CATEGORY_NAMES
const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest' },
  { value: 'price', label: 'Price: low to high' },
  { value: '-price', label: 'Price: high to low' },
  { value: '-rating', label: 'Top rated' },
]

// compact page list: 1 … 4 5 6 … 13
const pageList = (current, total) => {
  const set = new Set([1, total, current - 1, current, current + 1])
  const list = [...set].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out = []
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) out.push('…')
    out.push(p)
  })
  return out
}

export default function ProductListing() {
  const [params, setParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [searchTier, setSearchTier] = useState(1) // >1: the results are similar items, not exact matches
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [quick, setQuick] = useState(null) // product shown in the quick-view panel

  const { user } = useAuthStore()
  const { products: wishlist, toggle, fetchWishlist, isWishlisted } = useWishlistStore()

  const category = params.get('category') || ''
  const keyword = params.get('keyword') || ''
  const sort = params.get('sort') || '-createdAt'
  const minPrice = params.get('minPrice') || ''
  const maxPrice = params.get('maxPrice') || ''
  const page = Number(params.get('page') || 1)
  const flash = params.get('flash') === 'true'

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.set('page', '1') // filter badle to page 1 par wapas
    setParams(next)
  }

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/products', {
        params: { category, keyword, sort, minPrice, maxPrice, page, limit: 12, ...(flash && { isFlashSale: true }) },
      })
      setProducts(data.data)
      setPagination(data.pagination)
      setSearchTier(data.searchTier || 1)
    } catch {
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [category, keyword, sort, minPrice, maxPrice, page, flash])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  // page badalne par upar scroll ho
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [page])

  useEffect(() => {
    if (user) fetchWishlist()
  }, [user])

  const handleWishlist = async (e, id) => {
    e.preventDefault()
    if (!user) return
    await toggle(id)
  }

  return (
    <div className="pt-28 pb-20 mx-auto max-w-7xl px-6 lg:px-10">
      <div className="flex items-end justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest">
            {category || 'All products'}
          </h1>
          <p className="text-sm text-slate-550 dark:text-slate-450 mt-1.5">
            {loading ? 'Loading…' : `${pagination.total} results`}
            {!loading && keyword && ` for “${keyword}”`}
          </p>
          {!loading && keyword && searchTier > 1 && (
            <p className="mt-2 inline-block rounded-lg bg-signal/10 px-3 py-1.5 text-xs text-signal">
              {searchTier === 4
                ? `We couldn't find anything like “${keyword}”, so here are popular products instead.`
                : `No exact match for “${keyword}” — showing similar products.`}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="text-sm rounded-full border border-slate-150 dark:border-white/15 bg-transparent px-4 py-2.5 focus-ring outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} className="text-ink">
                {o.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="lg:hidden flex items-center gap-2 text-sm rounded-full border border-slate-150 dark:border-white/15 px-4 py-2.5 focus-ring"
          >
            <SlidersHorizontal size={14} /> Filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-10">
        {/* Filters sidebar */}
        <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block`}>
          <div className="space-y-8 sticky top-24">
            <div>
              <p className="text-sm font-medium mb-3">Category</p>
              <div className="space-y-2">
                <button
                  onClick={() => updateParam('category', '')}
                  className={`block text-sm ${!category ? 'text-signal font-medium' : 'text-slate-550 dark:text-slate-450'} hover:text-signal transition-colors`}
                >
                  All categories
                </button>
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => updateParam('category', c)}
                    className={`block text-sm ${category === c ? 'text-signal font-medium' : 'text-slate-550 dark:text-slate-450'} hover:text-signal transition-colors`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium mb-3">Price range</p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  defaultValue={minPrice}
                  onBlur={(e) => updateParam('minPrice', e.target.value)}
                  className="w-full text-sm rounded-lg border border-slate-150 dark:border-white/15 bg-transparent px-3 py-2 focus-ring outline-none"
                />
                <span className="text-slate-450">–</span>
                <input
                  type="number"
                  placeholder="Max"
                  defaultValue={maxPrice}
                  onBlur={(e) => updateParam('maxPrice', e.target.value)}
                  className="w-full text-sm rounded-lg border border-slate-150 dark:border-white/15 bg-transparent px-3 py-2 focus-ring outline-none"
                />
              </div>
            </div>

            {(category || minPrice || maxPrice || keyword) && (
              <button
                onClick={() => setParams({})}
                className="flex items-center gap-1.5 text-sm text-signal hover:underline"
              >
                <X size={13} /> Clear filters
              </button>
            )}
          </div>
        </aside>

        {/* Product grid */}
        <div>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[4/5.5] rounded-2xl bg-slate-150/40 dark:bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-24 text-center text-slate-550 dark:text-slate-450">
              No products found. Try adjusting your filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {products.map((p, i) => (
                <motion.div
                  key={p._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 8) * 0.04 }}
                >
                  <Link to={`/products/${p.slug}`} className="group block rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10 hover:shadow-[0_16px_40px_-16px_rgba(11,11,13,0.2)] transition-all">
                    <div className="relative aspect-square overflow-hidden bg-slate-150/40 dark:bg-white/5">
                      <img
                        src={p.images?.[0]}
                        alt={p.name}
                        // first screen of cards loads right away; the rest start before they scroll into view
                        loading={i < 6 ? 'eager' : 'lazy'}
                        fetchPriority={i < 3 ? 'high' : 'auto'}
                        decoding="async"
                        onLoad={(e) => e.currentTarget.classList.remove('opacity-0')}
                        ref={(el) => { if (el?.complete && el.naturalWidth) el.classList.remove('opacity-0') }}
                        className="h-full w-full object-cover opacity-0 group-hover:scale-[1.04] transition duration-500"
                      />
                      {p.discountPrice > 0 && (
                        <span className="absolute top-3 left-3 bg-signal text-white text-[11px] font-mono px-2 py-1 rounded-full">
                          SALE
                        </span>
                      )}
                      <button
                        onClick={(e) => { e.preventDefault(); setQuick(p) }}
                        className="absolute inset-x-3 bottom-3 rounded-full bg-white/90 dark:bg-ink/90 backdrop-blur py-2 text-xs font-medium opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 focus-ring"
                      >
                        Quick view
                      </button>
                      {user && (
                        <button
                          onClick={(e) => handleWishlist(e, p._id)}
                          aria-label="Toggle wishlist"
                          className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/90 dark:bg-ink/90 backdrop-blur flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity focus-ring"
                        >
                          <Heart size={15} strokeWidth={1.8} className={isWishlisted(p._id) ? 'fill-signal text-signal' : ''} />
                        </button>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-slate-550 dark:text-slate-450 font-mono truncate">{p.store?.name}</p>
                      <p className="text-sm font-medium mt-1 truncate">{p.name}</p>
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="font-mono text-sm">
                          {formatPrice(p.discountPrice || p.price)}
                          {p.discountPrice > 0 && (
                            <span className="text-slate-450 line-through ml-1.5 text-xs">{formatPrice(p.price)}</span>
                          )}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-slate-550 dark:text-slate-450">
                          <Star size={12} className="fill-signal text-signal" />
                          {p.numReviews > 0 ? p.rating.toFixed(1) : 'New'}
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-12">
              <button
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
                className="h-9 px-4 rounded-full text-sm border border-slate-150 dark:border-white/15 disabled:opacity-30 hover:bg-slate-150/50 dark:hover:bg-white/5 transition-colors"
              >
                ← Prev
              </button>

              {pageList(page, pagination.pages).map((p, i) =>
                p === '…' ? (
                  <span key={`dots-${i}`} className="px-1 text-slate-450">…</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => updateParam('page', String(p))}
                    className={`h-9 w-9 rounded-full text-sm transition-colors ${
                      page === p
                        ? 'bg-ink dark:bg-paper text-paper dark:text-ink'
                        : 'hover:bg-slate-150/50 dark:hover:bg-white/5'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}

              <button
                disabled={page >= pagination.pages}
                onClick={() => updateParam('page', String(page + 1))}
                className="h-9 px-4 rounded-full text-sm border border-slate-150 dark:border-white/15 disabled:opacity-30 hover:bg-slate-150/50 dark:hover:bg-white/5 transition-colors"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </div>
      <QuickView product={quick} onClose={() => setQuick(null)} />
    </div>
  )
}