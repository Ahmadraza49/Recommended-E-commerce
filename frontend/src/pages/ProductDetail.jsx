import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart, Star, Truck, ShieldCheck, RotateCcw, Sparkles, Eye, ArrowLeft } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import { useCartStore } from '../store/cartStore'
import { useWishlistStore } from '../store/wishlistStore'
import { useAuthStore } from '../store/authStore'
import ReviewForm from '../components/ReviewForm'
import Recommendations from '../components/Recommendations'
import FrequentlyBoughtTogether from '../components/FrequentlyBoughtTogether'
import { flyToCart } from '../lib/flyToCart'
export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const goBack = () => {
    if (window.history.state && window.history.state.idx > 0) navigate(-1)
    else navigate('/products')
  }
  const { user } = useAuthStore()
  const { addToCart } = useCartStore()
  const { toggle, isWishlisted, fetchWishlist } = useWishlistStore()

  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [reviews, setReviews] = useState([])
  const [aiSummary, setAiSummary] = useState('')
  const [summaryLoading, setSummaryLoading] = useState(false)

  const [activeImage, setActiveImage] = useState(0)
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState('')
  const [reviewState, setReviewState] = useState(null) // { canReview, reason }

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/products/${slug}`)
        setProduct(data.data)
        setActiveImage(0)
        setColor(data.data.colors?.[0] || '')
        setSize(data.data.sizes?.[0] || '')

        const [relRes, revRes] = await Promise.all([
          api.get(`/products/${slug}/related`),
          api.get(`/products/${data.data._id}/reviews`),
        ])
        setRelated(relRes.data.data)
        setReviews(revRes.data.data)
      } catch {
        navigate('/products')
      }
    }
    load()
    if (user) fetchWishlist()
  }, [slug])

  // can this user review the product? (bought it, received it, hasn't reviewed yet)
  useEffect(() => {
    if (!user || !product) {
      setReviewState(null)
      return
    }
    api
      .get(`/products/${product._id}/reviews/can-review`)
      .then(({ data }) => setReviewState(data.data))
      .catch(() => setReviewState(null))
  }, [user, product?._id])

  const handleReviewDone = async () => {
    const { data } = await api.get(`/products/${product._id}/reviews`)
    const list = data.data
    setReviews(list)
    setProduct((p) => ({
      ...p,
      numReviews: list.length,
      rating: list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0,
    }))
    setReviewState({ canReview: false, reason: 'already_reviewed' })
  }

  const loadAiSummary = async () => {
    if (!product) return
    setSummaryLoading(true)
    try {
      const { data } = await api.get(`/products/${product._id}/reviews/summary`)
      setAiSummary(data.data)
    } catch (err) {
      setAiSummary(getErrorMessage(err))
    } finally {
      setSummaryLoading(false)
    }
  }

  // returns true if the item was added, false otherwise
  const handleAddToCart = async () => {
    if (!user || !localStorage.getItem('apex_token')) {
      navigate('/login', { state: { from: `/products/${slug}` } })
      return false
    }
    setAdding(true)
    try {
      await addToCart(product._id, qty, color, size)
      setToast('Added to cart')
      setTimeout(() => setToast(''), 2000)
      return true
    } catch (err) {
      // session expired while browsing: send them to sign in instead of showing a raw error
      if (err.response?.status === 401) {
        navigate('/login', { state: { from: `/products/${slug}` } })
        return false
      }
      setToast(getErrorMessage(err))
      setTimeout(() => setToast(''), 2500)
      return false
    } finally {
      setAdding(false)
    }
  }

  // only go to checkout if the add really worked
  const handleBuyNow = async () => {
    const ok = await handleAddToCart()
    if (ok) navigate('/checkout')
  }

  if (!product) {
    return <div className="pt-32 text-center text-slate-550">Loading…</div>
  }

  const price = product.discountPrice || product.price

  return (
    <div className="pt-28 pb-24 mx-auto max-w-7xl px-6 lg:px-10">
      {/* Back button */}
      <button
        onClick={goBack}
        className="flex items-center gap-2 mb-6 -mt-2 text-sm text-slate-550 dark:text-slate-450 hover:text-ink dark:hover:text-paper transition-colors"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-14">
        {/* Gallery */}
        <div>
          <div data-gallery-main className="aspect-square rounded-2xl overflow-hidden bg-slate-150/40 dark:bg-white/5">
            <img
              src={product.images[activeImage]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 mt-4">
              {product.images.map((img, i) => (
                <button
                  key={img}
                  onClick={() => setActiveImage(i)}
                  className={`h-20 w-20 rounded-xl overflow-hidden border-2 transition-colors ${
                    activeImage === i ? 'border-signal' : 'border-transparent'
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <Link to={`/stores/${product.store?.slug}`} className="text-xs font-mono text-signal hover:underline">
            {product.store?.name}
          </Link>
          <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mt-2">
            {product.name}
          </h1>

          <div className="flex items-center gap-4 mt-3">
            <span className="flex items-center gap-1 text-sm">
              {product.numReviews > 0 ? (
                <>
                  <Star size={14} className="fill-signal text-signal" />
                  {product.rating.toFixed(1)}
                  <span className="text-slate-550 dark:text-slate-450">
                    ({product.numReviews} review{product.numReviews > 1 ? 's' : ''})
                  </span>
                </>
              ) : (
                <span className="text-slate-550 dark:text-slate-450">No reviews yet</span>
              )}
            </span>
            <span className={`text-xs font-mono ${product.stockQuantity > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of stock'}
            </span>
            {product.views > 0 && (
              <span className="flex items-center gap-1 text-xs text-slate-450">
                <Eye size={13} /> {product.views} views
              </span>
            )}
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-mono text-2xl">{formatPrice(price)}</span>
            {product.discountPrice > 0 && (
              <span className="font-mono text-base text-slate-450 line-through">{formatPrice(product.price)}</span>
            )}
          </div>

          <p className="text-slate-550 dark:text-slate-450 mt-5 leading-relaxed">{product.description}</p>

          {product.colors?.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-medium mb-2">Color</p>
              <div className="flex gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`px-3.5 py-1.5 rounded-full text-sm border transition-colors ${
                      color === c ? 'border-signal text-signal' : 'border-slate-150 dark:border-white/15'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes?.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-medium mb-2">Size</p>
              <div className="flex gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`h-9 w-9 rounded-full text-sm border transition-colors ${
                      size === s ? 'border-signal text-signal' : 'border-slate-150 dark:border-white/15'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center gap-4">
            <div className="flex items-center border border-slate-150 dark:border-white/15 rounded-full">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-10 h-10 focus-ring rounded-full">−</button>
              <span className="w-8 text-center text-sm font-mono">{qty}</span>
              <button onClick={() => setQty(qty + 1)} className="w-10 h-10 focus-ring rounded-full">+</button>
            </div>
            {user && (
              <button
                onClick={() => toggle(product._id)}
                aria-label="Toggle wishlist"
                className="h-11 w-11 rounded-full border border-slate-150 dark:border-white/15 flex items-center justify-center focus-ring"
              >
                <Heart size={17} className={isWishlisted(product._id) ? 'fill-signal text-signal' : ''} />
              </button>
            )}
          </div>

          <div className="mt-5 flex gap-3">
            <button
              onClick={async (e) => {
                const galleryImg = document.querySelector('[data-gallery-main]') || e.currentTarget
                const ok = await handleAddToCart()
                if (ok) flyToCart(galleryImg, product.images?.[activeImage])
              }}
              disabled={adding || product.stockQuantity === 0}
              className="flex-1 px-6 py-3.5 rounded-full border border-ink dark:border-paper font-medium hover:bg-slate-150/40 dark:hover:bg-white/5 transition-colors disabled:opacity-40 focus-ring"
            >
              Add to cart
            </button>
            <button
              onClick={handleBuyNow}
              disabled={adding || product.stockQuantity === 0}
              className="flex-1 px-6 py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-40 focus-ring"
            >
              Buy now
            </button>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-3 text-xs text-slate-550 dark:text-slate-450">
            <div className="flex flex-col items-center text-center gap-1.5 py-3 rounded-xl bg-slate-150/30 dark:bg-white/5">
              <Truck size={16} /> Fast delivery
            </div>
            <div className="flex flex-col items-center text-center gap-1.5 py-3 rounded-xl bg-slate-150/30 dark:bg-white/5">
              <RotateCcw size={16} /> 14-day returns
            </div>
            <div className="flex flex-col items-center text-center gap-1.5 py-3 rounded-xl bg-slate-150/30 dark:bg-white/5">
              <ShieldCheck size={16} /> Verified seller
            </div>
          </div>
        </div>
      </div>

      <FrequentlyBoughtTogether product={product} />

      {/* AI Review Summary + Reviews */}
      <section className="mt-24 max-w-3xl">
        <h2 className="font-display font-semibold text-2xl tracking-tightest mb-5">Reviews</h2>

        {/* Write a review */}
        <div className="mb-8">
          {!user ? (
            <p className="text-sm text-slate-550 dark:text-slate-450">
              <Link to="/login" state={{ from: `/products/${slug}` }} className="text-signal hover:underline">
                Sign in
              </Link>{' '}
              to review products you've bought.
            </p>
          ) : reviewState?.canReview ? (
            <div className="rounded-2xl border border-slate-150 dark:border-white/10 p-5">
              <p className="text-sm font-medium mb-3">Write a review</p>
              <ReviewForm productId={product._id} onDone={handleReviewDone} />
            </div>
          ) : reviewState?.reason === 'already_reviewed' ? (
            <p className="text-sm text-slate-550 dark:text-slate-450">You've already reviewed this product. Thank you!</p>
          ) : reviewState?.reason === 'not_purchased' ? (
            <p className="text-sm text-slate-550 dark:text-slate-450">
              Only customers who have received this product can review it.
            </p>
          ) : null}
        </div>

        {!aiSummary && !summaryLoading && reviews.length > 0 && (
          <button
            onClick={loadAiSummary}
            className="inline-flex items-center gap-2 text-sm rounded-full border border-signal/30 text-signal px-4 py-2 mb-6 hover:bg-signal/5 transition-colors focus-ring"
          >
            <Sparkles size={14} /> Summarize {reviews.length} reviews with AI
          </button>
        )}
        {summaryLoading && (
          <p className="text-sm text-slate-550 dark:text-slate-450 mb-6">Reading reviews…</p>
        )}
        {aiSummary && (
          <div className="rounded-2xl border border-signal/20 bg-signal/5 p-5 mb-8 text-sm whitespace-pre-line">
            <p className="flex items-center gap-2 font-medium text-signal mb-2">
              <Sparkles size={14} /> AI summary
            </p>
            {aiSummary}
          </div>
        )}

        <div className="space-y-6">
          {reviews.length === 0 && (
            <p className="text-sm text-slate-550 dark:text-slate-450">No reviews yet.</p>
          )}
          {reviews.map((r) => (
            <div key={r._id} className="border-b border-slate-150 dark:border-white/10 pb-6">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{r.user?.name}</span>
                <span className="flex items-center gap-0.5 text-xs text-signal">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} size={11} className="fill-signal" />
                  ))}
                </span>
              </div>
              <p className="text-sm text-slate-550 dark:text-slate-450 mt-2">{r.comment}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="font-display font-semibold text-2xl tracking-tightest mb-6">You may also like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <Link
                key={p._id}
                to={`/products/${p.slug}`}
                className="group rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10 hover:shadow-lg transition-all"
              >
                <div className="aspect-square overflow-hidden bg-slate-150/40 dark:bg-white/5">
                  <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="p-4">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="font-mono text-sm mt-1">{formatPrice(p.discountPrice || p.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-ink text-paper text-sm px-5 py-3 rounded-full shadow-lg z-50"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}