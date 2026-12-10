import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Minus, Plus, X, ShoppingBag } from 'lucide-react'
import { useCartStore } from '../store/cartStore'
import { formatPrice } from '../lib/format'

export default function Cart() {
  const navigate = useNavigate()
  const { items, loading, fetchCart, updateQuantity, removeItem, total } = useCartStore()

  useEffect(() => {
    fetchCart()
  }, [])

  if (loading) {
    return <div className="pt-32 text-center text-slate-550">Loading cart…</div>
  }

  if (!items.length) {
    return (
      <div className="pt-32 pb-24 flex flex-col items-center text-center px-6">
        <div className="h-14 w-14 rounded-full bg-slate-150/50 dark:bg-white/5 flex items-center justify-center mb-5">
          <ShoppingBag size={22} className="text-slate-450" />
        </div>
        <h1 className="font-display font-semibold text-2xl tracking-tightest">Your cart is empty</h1>
        <p className="text-sm text-slate-550 dark:text-slate-450 mt-2 max-w-xs">
          Nothing here yet — go find something you'll love.
        </p>
        <Link
          to="/products"
          className="mt-7 px-6 py-3 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal transition-colors"
        >
          Browse products
        </Link>
      </div>
    )
  }

  return (
    <div className="pt-28 pb-24 mx-auto max-w-5xl px-6 lg:px-10">
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-10">Your cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10">
        <div className="space-y-4">
          <AnimatePresence>
            {items.map((item) => {
              const p = item.product
              if (!p) return null
              const price = p.discountPrice || p.price
              return (
                <motion.div
                  key={p._id + item.color + item.size}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex gap-4 border border-slate-150 dark:border-white/10 rounded-2xl p-4"
                >
                  <Link to={`/products/${p.slug}`} className="shrink-0">
                    <img
                      src={p.images?.[0]}
                      alt={p.name}
                      className="h-24 w-24 rounded-xl object-cover bg-slate-150/40 dark:bg-white/5"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <Link to={`/products/${p.slug}`} className="text-sm font-medium hover:text-signal transition-colors">
                        {p.name}
                      </Link>
                      <button
                        onClick={() => removeItem(p._id)}
                        aria-label="Remove item"
                        className="text-slate-450 hover:text-red-500 transition-colors shrink-0"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    {(item.color || item.size) && (
                      <p className="text-xs text-slate-550 dark:text-slate-450 mt-1">
                        {[item.color, item.size].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center gap-3 border border-slate-150 dark:border-white/15 rounded-full px-2 py-1">
                        <button
                          onClick={() => updateQuantity(p._id, Math.max(1, item.quantity - 1))}
                          className="h-6 w-6 flex items-center justify-center hover:text-signal"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-mono w-4 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(p._id, item.quantity + 1)}
                          className="h-6 w-6 flex items-center justify-center hover:text-signal"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <span className="font-mono text-sm">{formatPrice(price * item.quantity)}</span>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        <div className="h-fit border border-slate-150 dark:border-white/10 rounded-2xl p-6 sticky top-24">
          <h2 className="font-medium mb-5">Order summary</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-550 dark:text-slate-450">
              <span>Subtotal</span>
              <span className="font-mono">{formatPrice(total())}</span>
            </div>
            <div className="flex justify-between text-slate-550 dark:text-slate-450">
              <span>Shipping</span>
              <span className="font-mono">{total() > 5000 ? 'Free' : formatPrice(250)}</span>
            </div>
          </div>
          <div className="border-t border-slate-150 dark:border-white/10 mt-4 pt-4 flex justify-between font-medium">
            <span>Total</span>
            <span className="font-mono">{formatPrice(total() + (total() > 5000 ? 0 : 250))}</span>
          </div>
          <button
            onClick={() => navigate('/checkout')}
            className="w-full mt-6 py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors"
          >
            Proceed to checkout
          </button>
        </div>
      </div>
    </div>
  )
}
