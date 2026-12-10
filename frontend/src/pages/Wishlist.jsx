import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Star } from 'lucide-react'
import { useWishlistStore } from '../store/wishlistStore'
import { formatPrice } from '../lib/format'

export default function Wishlist() {
  const { products, loading, fetchWishlist, toggle } = useWishlistStore()

  useEffect(() => {
    fetchWishlist()
  }, [])

  return (
    <div className="pt-28 pb-24 mx-auto max-w-7xl px-6 lg:px-10">
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-10">Wishlist</h1>

      {loading ? (
        <p className="text-slate-550 dark:text-slate-450">Loading…</p>
      ) : products.length === 0 ? (
        <div className="text-center py-16">
          <Heart size={28} className="mx-auto text-slate-450 mb-4" />
          <p className="text-slate-550 dark:text-slate-450">Nothing saved yet — tap the heart on any product.</p>
          <Link to="/products" className="inline-block mt-5 text-sm text-signal hover:underline">
            Browse products →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {products.map((p) => (
            <div key={p._id} className="group rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10">
              <Link to={`/products/${p.slug}`} className="relative aspect-square block overflow-hidden bg-slate-150/40 dark:bg-white/5">
                <img src={p.images?.[0]} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </Link>
              <div className="p-4">
                <p className="text-sm font-medium truncate">{p.name}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="font-mono text-sm">{formatPrice(p.discountPrice || p.price)}</span>
                  <button onClick={() => toggle(p._id)} aria-label="Remove from wishlist">
                    <Heart size={16} className="fill-signal text-signal" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
