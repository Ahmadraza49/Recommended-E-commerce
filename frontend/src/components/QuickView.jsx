import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X, Check } from 'lucide-react'
import { formatPrice } from '../lib/format'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { getErrorMessage } from '../lib/api'
import { flyToCart } from '../lib/flyToCart'

// Side panel that slides in when a product card's "Quick view" is clicked:
// the picture, size/colour and Add to cart without leaving the listing.
export default function QuickView({ product, onClose }) {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const { user } = useAuthStore()
  const { addToCart } = useCartStore()
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const [state, setState] = useState('idle') // idle | adding | added
  const [error, setError] = useState('')

  useEffect(() => {
    setSize(product?.sizes?.[0] || '')
    setColor(product?.colors?.[0] || '')
    setState('idle')
    setError('')
  }, [product])

  // Esc closes, page behind does not scroll
  useEffect(() => {
    if (!product) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [product, onClose])

  const add = async (e) => {
    const imgEl = e.currentTarget.closest('aside')?.querySelector('img') || e.currentTarget
    if (!user || !localStorage.getItem('apex_token')) {
      navigate('/login', { state: { from: `/products/${product.slug}` } })
      return
    }
    setState('adding')
    setError('')
    try {
      await addToCart(product._id, 1, color, size)
      flyToCart(imgEl, product.images?.[0])
      setState('added')
      setTimeout(() => setState('idle'), 1800)
    } catch (err) {
      if (err.response?.status === 401) navigate('/login', { state: { from: `/products/${product.slug}` } })
      else setError(getErrorMessage(err))
      setState('idle')
    }
  }

  // each block fades up a little after the previous one
  const rise = (i) =>
    reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.12 + i * 0.06, duration: 0.35, ease: 'easeOut' } }

  const chip = (active) =>
    `min-w-9 h-9 px-3 rounded-full text-sm border transition-colors ${
      active ? 'bg-ink text-paper dark:bg-paper dark:text-ink border-transparent' : 'border-slate-150 dark:border-white/15 hover:border-signal'
    }`

  return (
    <AnimatePresence>
      {product && (
        <>
          <motion.div
            key="qv-backdrop"
            className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            key="qv-panel"
            role="dialog"
            aria-label={`Quick view: ${product.name}`}
            className="fixed right-0 top-0 bottom-0 z-[61] w-full sm:w-[26rem] overflow-y-auto bg-paper dark:bg-ink-surface shadow-2xl"
            initial={reduce ? { opacity: 0 } : { x: '100%' }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
          >
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 z-10 h-9 w-9 rounded-full bg-white/90 dark:bg-ink/90 backdrop-blur flex items-center justify-center focus-ring"
            >
              <X size={16} />
            </button>

            <div className="aspect-square bg-slate-150/40 dark:bg-white/5 overflow-hidden">
              <motion.img
                src={product.images?.[0]}
                alt={product.name}
                className="h-full w-full object-cover"
                initial={reduce ? false : { scale: 1.08 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
              />
            </div>

            <div className="p-6 space-y-5">
              <motion.div {...rise(0)}>
                <p className="text-xs font-mono text-slate-550 dark:text-slate-450">{product.store?.name || product.category}</p>
                <h2 className="font-display font-semibold text-xl mt-1">{product.name}</h2>
                <p className="font-mono mt-2">
                  {formatPrice(product.discountPrice || product.price)}
                  {product.discountPrice > 0 && (
                    <span className="text-slate-450 line-through ml-2 text-sm">{formatPrice(product.price)}</span>
                  )}
                </p>
              </motion.div>

              {product.colors?.length > 0 && (
                <motion.div {...rise(1)}>
                  <p className="text-xs text-slate-550 dark:text-slate-450 mb-2">Colour</p>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((c) => (
                      <button key={c} onClick={() => setColor(c)} className={chip(color === c)}>{c}</button>
                    ))}
                  </div>
                </motion.div>
              )}

              {product.sizes?.length > 0 && (
                <motion.div {...rise(2)}>
                  <p className="text-xs text-slate-550 dark:text-slate-450 mb-2">Size</p>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((s) => (
                      <button key={s} onClick={() => setSize(s)} className={chip(size === s)}>{s}</button>
                    ))}
                  </div>
                </motion.div>
              )}

              <motion.div {...rise(3)} className="space-y-3 pt-1">
                {error && <p className="text-sm text-red-500">{error}</p>}
                <button
                  onClick={add}
                  disabled={state === 'adding' || product.stockQuantity === 0}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-50 focus-ring"
                >
                  {product.stockQuantity === 0 ? 'Out of stock' : state === 'added' ? (<><Check size={16} /> Added</>) : state === 'adding' ? 'Adding…' : 'Add to cart'}
                </button>
                <Link
                  to={`/products/${product.slug}`}
                  onClick={onClose}
                  className="block text-center text-sm text-slate-550 dark:text-slate-450 hover:text-signal transition-colors"
                >
                  View full details →
                </Link>
              </motion.div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
