import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Truck, CreditCard, Smartphone, Package, Tag, X, Check } from 'lucide-react'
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
  const { items, total, clearCart } = useCartStore()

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

  const shipping = total() > 5000 ? 0 : 250
  const discount = coupon?.discountAmount || 0
  const grandTotal = total() + shipping - discount

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return
    setPromoError('')
    setApplying(true)
    try {
      const { data } = await api.post('/coupons/validate', {
        code: promoCode.trim(),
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

  if (!items.length) {
    navigate('/cart')
    return null
  }

  return (
    <div className="pt-28 pb-24 mx-auto max-w-5xl px-6 lg:px-10">
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-10">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10">
        <div className="space-y-8">
          <section>
            <h2 className="flex items-center gap-2 font-medium mb-4">
              <Truck size={16} className="text-signal" /> Shipping details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'fullName', label: 'Full name', span: 2 },
                { key: 'phone', label: 'Phone number', span: 2 },
                { key: 'province', label: 'Province' },
                { key: 'city', label: 'City' },
                { key: 'street', label: 'Street address', span: 2 },
                { key: 'postalCode', label: 'Postal code' },
              ].map((f) => (
                <div key={f.key} className={f.span === 2 ? 'sm:col-span-2' : ''}>
                  <label className="text-sm font-medium block mb-1.5">{f.label}</label>
                  <input
                    required
                    value={address[f.key]}
                    onChange={(e) => setAddress({ ...address, [f.key]: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm"
                  />
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-medium mb-4">Payment method</h2>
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
          </section>
        </div>

        <div className="h-fit border border-slate-150 dark:border-white/10 rounded-2xl p-6 sticky top-24">
          <h2 className="font-medium mb-5">Order summary</h2>
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1 mb-4">
            {items.map((i) => (
              <div key={i.product._id} className="flex justify-between text-sm">
                <span className="truncate max-w-[65%] text-slate-550 dark:text-slate-450">
                  {i.product.name} × {i.quantity}
                </span>
                <span className="font-mono">{formatPrice((i.product.discountPrice || i.product.price) * i.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mb-4">
            {coupon ? (
              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-signal/10 border border-signal/30 text-sm">
                <span className="flex items-center gap-1.5 text-signal font-medium">
                  <Check size={14} /> {coupon.welcome ? `🔥 Welcome offer · ${coupon.code}` : `${coupon.code} applied`}
                </span>
                <button type="button" onClick={handleRemovePromo} className="text-slate-550 dark:text-slate-450 hover:text-red-500 focus-ring">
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
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  disabled={applying || !promoCode.trim()}
                  className="px-4 py-2.5 rounded-xl border border-slate-150 dark:border-white/15 text-sm font-medium hover:border-signal hover:text-signal transition-colors disabled:opacity-50 focus-ring"
                >
                  {applying ? '…' : 'Apply'}
                </button>
              </div>
            )}
            {promoError && <p className="text-xs text-red-500 mt-1.5">{promoError}</p>}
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
            <div className="flex justify-between font-medium pt-2 border-t border-slate-150 dark:border-white/10">
              <span>Total</span>
              <span className="font-mono">{formatPrice(grandTotal)}</span>
            </div>
          </div>

          {error && <p className="text-sm text-red-500 mt-4">{error}</p>}

          <button
            type="submit"
            disabled={placing}
            className="w-full mt-6 py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
          >
            {placing ? 'Placing order…' : 'Place order'}
          </button>
        </div>
      </form>
    </div>
  )
}
