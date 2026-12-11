import { useEffect, useState } from 'react'
import { useParams, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Circle } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import { useAuthStore } from '../store/authStore'
import ReviewForm from '../components/ReviewForm'

const STEPS = ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered']

// one product row; once the order is delivered the buyer can review it right here
function OrderItem({ item, canReview }) {
  const [open, setOpen] = useState(false)
  const productId = item.product?._id || item.product

  return (
    <div>
      <div className="flex gap-4">
        <img src={item.image} alt={item.name} className="h-16 w-16 rounded-lg object-cover bg-slate-150/40" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{item.name}</p>
          <p className="text-xs text-slate-550 dark:text-slate-450">Qty {item.quantity}</p>
        </div>
        <span className="font-mono text-sm">{formatPrice(item.price * item.quantity)}</span>
      </div>

      {canReview && (
        <div className="mt-3 sm:ml-20">
          {open ? (
            <ReviewForm productId={productId} />
          ) : (
            <button onClick={() => setOpen(true)} className="text-xs text-signal hover:underline">
              Write a review
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function OrderDetail() {
  const { id } = useParams()
  const location = useLocation()
  const { user } = useAuthStore()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.data))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="pt-32 text-center text-slate-550">Loading…</div>
  if (!order) return <div className="pt-32 text-center text-slate-550">Order not found.</div>

  const currentStepIndex = STEPS.indexOf(order.status)

  const handleCancel = async () => {
    setCancelError('')
    setCancelling(true)
    try {
      const { data } = await api.put(`/orders/${order._id}/cancel`)
      setOrder((prev) => ({ ...prev, ...data.data, user: prev.user }))
      setConfirmCancel(false)
    } catch (err) {
      setCancelError(getErrorMessage(err))
    } finally {
      setCancelling(false)
    }
  }

  // only the buyer of a delivered order can review (not the seller / admin looking at it)
  const isBuyer = user && String(order.user?._id || order.user) === String(user._id)
  const canReview = order.status === 'delivered' && isBuyer
  const canCancel = isBuyer && ['pending', 'confirmed'].includes(order.status)

  return (
    <div className="pt-28 pb-24 mx-auto max-w-3xl px-6 lg:px-10">
      {location.state?.justPlaced && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 rounded-xl bg-signal/10 border border-signal/20 px-4 py-3 text-sm text-signal"
        >
          Order placed successfully — you'll get updates here as it ships.
        </motion.div>
      )}

      <div className="flex items-start justify-between flex-wrap gap-3 mb-10">
        <div className="min-w-0">
          <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest break-words">
            Order #{order.trackingId}
          </h1>
          <p className="text-sm text-slate-550 dark:text-slate-450 mt-1.5">
            Placed on {new Date(order.createdAt).toLocaleDateString()}
            {/* a courier is only named once the parcel has actually been handed over */}
            {['shipped', 'out_for_delivery', 'delivered'].includes(order.status) && order.courier
              ? ` · Courier: ${order.courier}`
              : order.status === 'cancelled' ? '' : ' · Courier assigned when shipped'}
          </p>
        </div>
        <span className="font-mono text-lg">{formatPrice(order.totalPrice)}</span>
      </div>

      {order.status === 'cancelled' && (
        <div className="mb-8 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          This order was cancelled.
        </div>
      )}

      {canCancel && (
        <div className="mb-8 flex items-center gap-3 flex-wrap">
          {confirmCancel ? (
            <>
              <span className="text-sm">Cancel this order?</span>
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="rounded-full bg-red-600 text-white px-4 py-1.5 text-sm font-medium disabled:opacity-60"
              >
                {cancelling ? 'Cancelling…' : 'Yes, cancel'}
              </button>
              <button
                onClick={() => setConfirmCancel(false)}
                className="rounded-full border border-slate-150 dark:border-white/15 px-4 py-1.5 text-sm"
              >
                Keep order
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirmCancel(true)}
              className="rounded-full border border-slate-150 dark:border-white/15 px-4 py-1.5 text-sm hover:border-red-500/50 hover:text-red-600"
            >
              Cancel order
            </button>
          )}
          {cancelError && <span className="text-sm text-red-600 dark:text-red-400">{cancelError}</span>}
        </div>
      )}

      {order.status !== 'cancelled' && (
        <div className="flex items-start mb-12">
          {STEPS.map((step, i) => (
            <div key={step} className="flex items-start flex-1 last:flex-none">
              {/* labels may wrap on phones (e.g. "Out for delivery") so five steps always fit */}
              <div className="flex flex-col items-center gap-2 w-[52px] sm:w-auto">
                {i <= currentStepIndex ? (
                  <CheckCircle2 size={22} className="text-signal" />
                ) : (
                  <Circle size={22} className="text-slate-450" />
                )}
                <span className="text-[10px] sm:text-[11px] leading-tight text-center text-slate-550 dark:text-slate-450 capitalize sm:whitespace-nowrap">
                  {step.replace(/_/g, ' ')}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-[2px] mx-1 mt-[10px] ${i < currentStepIndex ? 'bg-signal' : 'bg-slate-150 dark:bg-white/10'}`} />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="border border-slate-150 dark:border-white/10 rounded-2xl p-5 space-y-5 mb-8">
        {order.items.map((item) => (
          <OrderItem key={item.product?._id || item.product} item={item} canReview={canReview} />
        ))}
      </div>

      {/* price breakdown */}
      <div className="rounded-2xl border border-slate-150 dark:border-white/10 p-5 mb-8 text-sm space-y-2.5">
        <div className="flex justify-between">
          <span className="text-slate-550 dark:text-slate-450">Items</span>
          <span className="font-mono">{formatPrice(order.itemsPrice)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-550 dark:text-slate-450">Delivery</span>
          <span className="font-mono">{order.shippingPrice > 0 ? formatPrice(order.shippingPrice) : 'Free'}</span>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</span>
            <span className="font-mono">− {formatPrice(order.discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-slate-150 dark:border-white/10 pt-3 font-medium">
          <span>Total</span>
          <span className="font-mono">{formatPrice(order.totalPrice)}</span>
        </div>
        {order.shippingPrice > 0 && (
          <p className="text-xs text-slate-450">Delivery is free on orders above Rs 5,000.</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
        <div>
          <p className="font-medium mb-2">Shipping address</p>
          <p className="text-slate-550 dark:text-slate-450 leading-relaxed">
            {order.shippingAddress?.fullName}<br />
            {order.shippingAddress?.street}, {order.shippingAddress?.city}<br />
            {order.shippingAddress?.province} {order.shippingAddress?.postalCode}<br />
            {order.shippingAddress?.phone}
          </p>
        </div>
        <div>
          <p className="font-medium mb-2">Payment</p>
          <p className="text-slate-550 dark:text-slate-450 capitalize">
            {order.paymentMethod} · {order.paymentStatus}
          </p>
        </div>
      </div>
    </div>
  )
}