import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Truck, CreditCard, Smartphone, Package, Tag, X, Check, ShieldCheck, RotateCcw, ArrowLeft } from 'lucide-react'
import { useCartStore } from '../store/cartStore'
import { formatPrice } from '../lib/format'
import api from '../lib/api'
import { useOfferStore } from '../store/offerStore'

const PAYMENT_OPTIONS = [
  { value: 'cod', label: 'Cash on Delivery', icon: Package },
  // online payment is not connected yet, so these are shown but cannot be chosen
  { value: 'jazzcash', label: 'JazzCash', icon: Smartphone, soon: true },
  { value: 'easypaisa', label: 'EasyPaisa', icon: Smartphone, soon: true },
  { value: 'card', label: 'Debit / Credit Card', icon: CreditCard, soon: true },
]

export default function Checkout() {
  const navigate = useNavigate()
  const { items, total, clearCart, loaded } = useCartStore()

  const [address, setAddress] = useState({
    fullName: '', phone: '', province: '', city: '', street: '', postalCode: '',
  })
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')

  const [promoCode, setPromoCode] = useState('')
  const [applying, setApplying] = useState(false)
  const [promoError, setPromoError] = useState('')
  const [coupon, setCoupon] = useState(null) // { code, discountAmount }

  // a claimed (and unused) welcome offer is applied for the buyer without typing anything
  const welcome = useOfferStore((s) => s.offer)
  const fetchOffer = useOfferStore((s) => s.fetchOffer)
  const autoTried = useRef(false)
  useEffect(() => {
    if (autoTried.current || coupon || !welcome?.active) return
    autoTried.current = true
    api
      .post('/coupons/validate', { code: welcome.code, cartTotal: total() })
      .then(({ data }) => setCoupon({ ...data.data, welcome: true }))
      .catch(() => {})
  }, [welcome?.active]) // eslint-disable-line react-hooks/exhaustive-deps

  // after the order the offer is used up — refresh so the navbar pill disappears
  useEffect(() => () => { fetchOffer() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // public offers this buyer hasn't used yet, shown as tap-to-apply cards
  const [offers, setOffers] = useState([])
  useEffect(() => {
    api.get('/coupons/available').then(({ data }) => setOffers(data.data)).catch(() => {})
  }, [])

  const shipping = total() > 5000 ? 0 : 250
  const discount = coupon?.discountAmount || 0
  const grandTotal = total() + shipping - discount

  const handleApplyPromo = async (codeArg) => {
    const code = (typeof codeArg === 'string' ? codeArg : promoCode).trim()
    if (!code) return
    setPromoError('')
    setApplying(true)
    try {
      const { data } = await api.post('/coupons/validate', {
        code,
        cartTotal: total(),
      })
      setCoupon(data.data)
    } catch (err) {
      setCoupon(null)
      setPromoError(err.response?.data?.message || 'Could not apply coupon')
    } finally {
      setApplying(false)
    }
  }

  const handleRemovePromo = () => {
    setCoupon(null)
    setPromoCode('')
    setPromoError('')
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    setError('')
    setPlacing(true)
    try {
      const { data } = await api.post('/orders', {
        shippingAddress: address,
        paymentMethod,
        couponCode: coupon?.code,
      })
      await clearCart()
      navigate(`/orders/${data.data._id}`, { state: { justPlaced: true } })
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (err.response
            ? 'Could not place order'
            : 'Cannot reach the server right now (it may be waking up). Please wait a few seconds and try again.')
      )
    } finally {
      setPlacing(false)
    }
  }

  if (!items.length && !loaded) {
    return <p className="py-32 text-center text-sm text-slate-450">Loading your cart…</p>
  }

  if (!items.length) {
    navigate('/cart')
    return null
  }

  const field =
    'w-full px-4 py-3.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-base sm:text-sm placeholder:text-slate-450/70'

  const summary = (
    <div className="h-fit border border-slate-150 dark:border-white/10 rounded-2xl p-5 sm:p-6 lg:sticky lg:top-24">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-medium">Order summary</h2>
        <span className="text-xs text-slate-550 dark:text-slate-450">{items.length} item{items.length > 1 ? 's' : ''}</span>
      </div>

      <div className="space-y-3 max-h-60 overflow-y-auto pr-1 mb-5">
        {items.map((i) => (
          <Link key={i.product._id} to={`/products/${i.product.slug}`} title="View product" className="group flex items-center gap-3 rounded-lg focus-ring">
            <div className="relative h-14 w-14 shrink-0 rounded-xl overflow-hidden bg-slate-150/40 dark:bg-white/5 border border-slate-150 dark:border-white/10">
              {i.product.images?.[0] && (
                <img src={i.product.images[0]} alt="" className="h-full w-full object-cover" />
              )}
              <span className="absolute -top-0 -right-0 min-w-[18px] h-[18px] px-1 grid place-items-center rounded-bl-lg bg-ink dark:bg-paper text-paper dark:text-ink text-[10px] font-mono">
                {i.quantity}
              </span>
            </div>
            <p className="flex-1 min-w-0 text-sm leading-snug line-clamp-2 group-hover:text-signal transition-colors">{i.product.name}</p>
            <span className="font-mono text-sm shrink-0">
              {formatPrice((i.product.discountPrice || i.product.price) * i.quantity)}
            </span>
          </Link>
        ))}
      </div>

      <div className="mb-5">
        {coupon ? (
          <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-signal/10 border border-signal/30 text-sm">
            <span className="flex items-center gap-1.5 text-signal font-medium">
              <Check size={14} /> {coupon.welcome ? `Welcome offer · ${coupon.code}` : `${coupon.code} applied`}
            </span>
            <button type="button" onClick={handleRemovePromo} aria-label="Remove promo code" className="text-slate-550 dark:text-slate-450 hover:text-red-500 focus-ring">
              <X size={14} />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-450" />
              <input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Promo code"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-base sm:text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => handleApplyPromo()}
              disabled={applying || !promoCode.trim()}
              className="px-4 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 text-sm font-medium hover:border-signal hover:text-signal transition-colors disabled:opacity-50 focus-ring"
            >
              {applying ? '…' : 'Apply'}
            </button>
          </div>
        )}
        {promoError && <p className="text-xs text-red-500 mt-1.5">{promoError}</p>}

        {!coupon && offers.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-medium text-slate-550 dark:text-slate-450 mb-2">Offers for you</p>
            <div className="space-y-2">
              {offers.map((o) => {
                const short = total() < o.minOrderAmount
                return (
                  <button
                    key={o._id}
                    type="button"
                    disabled={applying || short}
                    onClick={() => { setPromoCode(o.code); handleApplyPromo(o.code) }}
                    className="w-full flex items-center justify-between gap-3 text-left px-3 py-2.5 rounded-xl border border-dashed border-signal/40 hover:bg-signal/5 transition-colors disabled:opacity-50 disabled:hover:bg-transparent focus-ring"
                  >
                    <span className="min-w-0">
                      <span className="block font-mono text-sm font-medium text-signal">{o.code}</span>
                      <span className="block text-xs text-slate-550 dark:text-slate-450">
                        {o.discountType === 'percentage' ? `${o.discountValue}% off` : `${formatPrice(o.discountValue)} off`}
                        {o.minOrderAmount > 0 && ` · min ${formatPrice(o.minOrderAmount)}`}
                        {short && ' · add more items to use'}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-signal shrink-0">Apply</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-150 dark:border-white/10 pt-4 space-y-2 text-sm">
        <div className="flex justify-between text-slate-550 dark:text-slate-450">
          <span>Subtotal</span>
          <span className="font-mono">{formatPrice(total())}</span>
        </div>
        <div className="flex justify-between text-slate-550 dark:text-slate-450">
          <span>Shipping</span>
          <span className="font-mono">{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-signal">
            <span>Discount</span>
            <span className="font-mono">-{formatPrice(discount)}</span>
          </div>
        )}
        <div className="flex justify-between items-baseline font-medium pt-3 border-t border-slate-150 dark:border-white/10">
          <span>Total</span>
          <span className="font-mono text-lg">{formatPrice(grandTotal)}</span>
        </div>
        {shipping > 0 && (
          <p className="text-xs text-slate-550 dark:text-slate-450 pt-1">
            Add {formatPrice(5001 - total())} more for free shipping.
          </p>
        )}
      </div>

      {error && <p className="text-sm text-red-500 mt-4">{error}</p>}

      {/* desktop button; on phones the sticky bar below does this job */}
      <button
        type="submit"
        disabled={placing}
        className="hidden lg:block w-full mt-6 py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
      >
        {placing ? 'Placing order…' : `Place order · ${formatPrice(grandTotal)}`}
      </button>

      <div className="mt-5 flex items-center justify-center gap-4 text-[11px] text-slate-550 dark:text-slate-450">
        <span className="flex items-center gap-1"><ShieldCheck size={13} className="text-signal" /> Secure checkout</span>
        <span className="flex items-center gap-1"><RotateCcw size={13} className="text-signal" /> Easy returns</span>
      </div>
    </div>
  )

  return (
    <div className="pt-24 sm:pt-28 pb-36 lg:pb-24 mx-auto max-w-5xl px-4 sm:px-6 lg:px-10">
      <Link to="/cart" className="inline-flex items-center gap-1.5 text-sm text-slate-550 dark:text-slate-450 hover:text-signal transition-colors mb-4 focus-ring rounded">
        <ArrowLeft size={14} /> Back to cart
      </Link>
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-3">Checkout</h1>
      <ol className="flex items-center gap-2 text-xs mb-8 sm:mb-10 text-slate-550 dark:text-slate-450">
        <li><Link to="/cart" className="flex items-center gap-1.5 hover:text-signal transition-colors"><Check size={13} className="text-signal" /> Cart</Link></li>
        <li aria-hidden className="h-px w-5 bg-slate-150 dark:bg-white/15" />
        <li className="font-medium text-ink dark:text-paper">Details</li>
        <li aria-hidden className="h-px w-5 bg-slate-150 dark:bg-white/15" />
        <li>Confirmation</li>
      </ol>

      <form id="checkout-form" onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 lg:gap-10">
        <div className="space-y-6">
          <section className="border border-slate-150 dark:border-white/10 rounded-2xl p-5 sm:p-6">
            <h2 className="flex items-center gap-2.5 font-medium mb-5">
              <span className="grid place-items-center h-6 w-6 rounded-full bg-signal/10 text-signal text-xs font-mono">1</span>
              Delivery address
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="fullName" className="text-sm font-medium block mb-1.5">Full name</label>
                <input id="fullName" required autoComplete="name" placeholder="e.g. Ahmad Raza"
                  value={address.fullName} onChange={(e) => setAddress({ ...address, fullName: e.target.value })} className={field} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="phone" className="text-sm font-medium block mb-1.5">Phone number</label>
                <input id="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="03XX XXXXXXX"
                  value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} className={field} />
                <p className="text-xs text-slate-550 dark:text-slate-450 mt-1.5">The courier will call this number before delivery.</p>
              </div>
              <div>
                <label htmlFor="province" className="text-sm font-medium block mb-1.5">Province</label>
                <input id="province" required autoComplete="address-level1" placeholder="e.g. Punjab"
                  value={address.province} onChange={(e) => setAddress({ ...address, province: e.target.value })} className={field} />
              </div>
              <div>
                <label htmlFor="city" className="text-sm font-medium block mb-1.5">City</label>
                <input id="city" required autoComplete="address-level2" placeholder="e.g. Lahore"
                  value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} className={field} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="street" className="text-sm font-medium block mb-1.5">Street address</label>
                <input id="street" required autoComplete="street-address" placeholder="House no, street, area"
                  value={address.street} onChange={(e) => setAddress({ ...address, street: e.target.value })} className={field} />
              </div>
              <div>
                <label htmlFor="postalCode" className="text-sm font-medium block mb-1.5">Postal code</label>
                <input id="postalCode" required inputMode="numeric" autoComplete="postal-code" placeholder="e.g. 54000"
                  value={address.postalCode} onChange={(e) => setAddress({ ...address, postalCode: e.target.value })} className={field} />
              </div>
            </div>
          </section>

          <section className="border border-slate-150 dark:border-white/10 rounded-2xl p-5 sm:p-6">
            <h2 className="flex items-center gap-2.5 font-medium mb-5">
              <span className="grid place-items-center h-6 w-6 rounded-full bg-signal/10 text-signal text-xs font-mono">2</span>
              Delivery
            </h2>
            <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl border border-signal bg-signal/5 text-sm">
              <Truck size={16} className="text-signal shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">Standard delivery</p>
                <p className="text-xs text-slate-550 dark:text-slate-450">Free on orders over Rs 5,000</p>
              </div>
              <span className="font-mono text-sm">{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
            </div>
          </section>

          <section className="border border-slate-150 dark:border-white/10 rounded-2xl p-5 sm:p-6">
            <h2 className="flex items-center gap-2.5 font-medium mb-5">
              <span className="grid place-items-center h-6 w-6 rounded-full bg-signal/10 text-signal text-xs font-mono">3</span>
              Payment method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => !opt.soon && setPaymentMethod(opt.value)}
                  disabled={opt.soon}
                  aria-disabled={opt.soon}
                  className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors focus-ring ${
                    opt.soon
                      ? 'border-slate-150 dark:border-white/10 opacity-55 cursor-not-allowed'
                      : paymentMethod === opt.value
                        ? 'border-signal bg-signal/10 text-signal'
                        : 'border-slate-150 dark:border-white/15'
                  }`}
                >
                  <opt.icon size={16} /> {opt.label}
                  {opt.soon && (
                    <span className="ml-auto rounded-full bg-slate-150/70 dark:bg-white/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wide text-slate-550 dark:text-slate-450">
                      Soon
                    </span>
                  )}
                </button>
              ))}
            </div>
            {paymentMethod === 'cod' && (
              <p className="text-xs text-slate-550 dark:text-slate-450 mt-3">
                Pay in cash when your order arrives. No advance payment needed.
              </p>
            )}
          </section>
        </div>

        {summary}
      </form>

      {/* phones: total and the order button stay in reach while scrolling */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-150 dark:border-white/10 bg-paper/95 dark:bg-ink/95 backdrop-blur px-4 py-3 pr-24 flex items-center gap-4">
        <div className="min-w-0">
          <p className="text-[11px] text-slate-550 dark:text-slate-450 leading-none mb-1">Total</p>
          <p className="font-mono font-medium leading-none">{formatPrice(grandTotal)}</p>
        </div>
        <button
          type="submit"
          form="checkout-form"
          disabled={placing}
          className="flex-1 py-3 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium disabled:opacity-60"
        >
          {placing ? 'Placing…' : 'Place order'}
        </button>
      </div>
    </div>
  )
}
