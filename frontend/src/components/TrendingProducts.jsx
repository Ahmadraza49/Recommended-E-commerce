import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Heart, Star } from 'lucide-react'
import api from '../lib/api'
import { formatPrice } from '../lib/format'
import { useAuthStore } from '../store/authStore'
import { useWishlistStore } from '../store/wishlistStore'

export default function TrendingProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuthStore()
  const { toggle, isWishlisted, fetchWishlist } = useWishlistStore()

  useEffect(() => {
    api.get('/products', { params: { sort: '-rating', limit: 4 } }).then(({ data }) => {
      setProducts(data.data)
      setLoading(false)
    })
    if (user) fetchWishlist()
  }, [user])

  return (
    <section className="mx-auto max-w-7xl px-6 lg:px-10 py-20">
      <div className="flex items-end justify-between mb-10">
        <div>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest">
            Trending this week
          </h2>
          <p className="text-slate-550 dark:text-slate-450 mt-2">Picked by Apex AI based on live demand.</p>
        </div>
        <Link to="/products" className="hidden sm:block text-sm font-medium hover:text-signal transition-colors focus-ring">
          View all →
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[4/5.5] rounded-2xl bg-slate-150/40 dark:bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((p, i) => (
            <motion.div
              key={p._id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
              className="group rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10 hover:shadow-[0_16px_40px_-16px_rgba(11,11,13,0.2)] dark:hover:shadow-[0_16px_40px_-16px_rgba(0,0,0,0.6)] transition-all"
            >
              <Link to={`/products/${p.slug}`}>
                <div className="relative aspect-[4/5] overflow-hidden bg-slate-150/40 dark:bg-white/5">
                  <img
                    src={p.images?.[0]}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                  />
                  {user && (
                    <button
                      onClick={(e) => { e.preventDefault(); toggle(p._id) }}
                      aria-label="Add to wishlist"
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
                    <span className="font-mono text-sm">{formatPrice(p.discountPrice || p.price)}</span>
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
    </section>
  )
}
