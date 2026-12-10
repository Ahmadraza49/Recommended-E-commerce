import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Flame, X, Check, Loader2, Truck, ShoppingBag } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useOfferStore } from '../store/offerStore'

const DISMISS_KEY = 'apex_offer_dismissed'

// little sparks rising off the fire button / pill
const EMBERS = [
  { left: '8%', delay: '0s', size: 4 },
  { left: '22%', delay: '0.5s', size: 3 },
  { left: '38%', delay: '1.1s', size: 5 },
  { left: '54%', delay: '0.3s', size: 3 },
  { left: '68%', delay: '0.9s', size: 4 },
  { left: '82%', delay: '0.6s', size: 5 },
  { left: '93%', delay: '1.3s', size: 3 },
]

function Embers() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-0">
      {EMBERS.map((e, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-amber-300 animate-ember"
          style={{ left: e.left, top: 4, width: e.size, height: e.size, animationDelay: e.delay, boxShadow: '0 0 8px 2px rgba(251,191,36,0.9)' }}
        />
      ))}
    </span>
  )
}

// The shared fiery gradient used by the big claim button and the navbar pill
export const FIRE_BG =
  'bg-gradient-to-r from-orange-500 via-red-500 to-amber-400 bg-[length:200%_100%] animate-fireShift'

/* ---------------------------------------------------------------- navbar pill */

export function OfferPill({ onNavigate, className = '' }) {
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)
  const { offer, openPopup } = useOfferStore()
  // the offer belongs to a signed-in new account only — never show it to a visitor
  if (!user || !token || !offer) return null

  if (offer.eligible) {
    return (
      <button
        type="button"
        onClick={() => { openPopup(); onNavigate?.() }}
        className={`group relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_0_18px_rgba(249,115,22,0.55)] ${FIRE_BG} ${className}`}
      >
        <Embers />
        <Flame size={14} className="animate-flicker" fill="currentColor" />
        Claim {offer.percent}% OFF
      </button>
    )
  }

  if (offer.active) {
    return (
      <Link
        to="/cart"
        onClick={onNavigate}
        title={`Applied automatically on your next order (valid until ${new Date(offer.expiresAt).toLocaleDateString()})`}
        className={`inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400 ${className}`}
      >
        <Flame size={13} fill="currentColor" /> {offer.percent}% off is on
      </Link>
    )
  }

  return null
}

/* ---------------------------------------------------------------- main popup */

export default function WelcomeOffer() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const token = useAuthStore((s) => s.token)
  const { offer, popupOpen, claiming, error, fetchOffer, claim, openPopup, closePopup, reset } = useOfferStore()

  // load the offer status whenever someone signs in; forget it when they sign out
  useEffect(() => {
    if (token) fetchOffer()
    else reset()
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  // pop up once per visit on the home page for an account that hasn't claimed yet
  useEffect(() => {
    if (pathname !== '/' || !offer?.eligible || popupOpen) return
    if (sessionStorage.getItem(DISMISS_KEY)) return
    const t = setTimeout(openPopup, 900)
    return () => clearTimeout(t)
  }, [pathname, offer?.eligible]) // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, '1')
    closePopup()
  }

  useEffect(() => {
    if (!popupOpen) return
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [popupOpen])

  const claimed = !!offer?.claimed

  return (
    <AnimatePresence>
      {popupOpen && offer && token && (
        <motion.div
          key="welcome-offer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm px-5"
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Welcome offer"
            initial={{ opacity: 0, scale: 0.9, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-orange-500/30 bg-[#0d0a09] text-white shadow-[0_30px_90px_-20px_rgba(249,115,22,0.55)]"
          >
            {/* fire glow */}
            <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[130%] -translate-x-1/2 rounded-full bg-gradient-to-b from-orange-500/40 via-red-600/25 to-transparent blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-28 -right-16 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />

            <button
              onClick={close}
              aria-label="Close"
              className="absolute right-4 top-4 z-10 rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>

            <div className="relative px-7 pb-8 pt-10 text-center sm:px-9">
              {!claimed ? (
                <>
                  <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-orange-500/30 blur-xl animate-pulseGlow" />
                    <Flame size={54} className="relative animate-flicker text-orange-400 drop-shadow-[0_0_14px_rgba(251,146,60,0.9)]" fill="currentColor" />
                  </div>

                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-orange-300">Welcome gift · new accounts</p>

                  <h2 className="mt-3 font-display font-semibold leading-none tracking-tightest">
                    <span className="bg-gradient-to-b from-amber-200 via-orange-400 to-red-500 bg-clip-text text-[84px] text-transparent sm:text-[96px]">
                      {offer.percent}%
                    </span>
                    <span className="ml-2 align-top text-3xl text-white/90">OFF</span>
                  </h2>

                  <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-white/70">
                    On <strong className="text-white">everything</strong> in your cart. Claim it now and the discount is applied
                    automatically at checkout.
                  </p>

                  {error && (
                    <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>
                  )}

                  <button
                    onClick={claim}
                    disabled={claiming}
                    className={`group relative mt-7 w-full rounded-full py-4 text-base font-bold tracking-wide text-white shadow-[0_0_34px_rgba(249,115,22,0.65)] transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 ${FIRE_BG}`}
                  >
                    <Embers />
                    <span className="relative inline-flex items-center justify-center gap-2">
                      {claiming ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Flame size={19} className="animate-flicker" fill="currentColor" />
                      )}
                      {claiming ? 'Claiming…' : `CLAIM MY ${offer.percent}% OFF`}
                    </span>
                  </button>

                  <button onClick={close} className="mt-4 text-xs text-white/45 transition-colors hover:text-white/80">
                    Maybe later
                  </button>
                </>
              ) : (
                <>
                  <motion.div
                    initial={{ scale: 0, rotate: -30 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                    className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-red-500 shadow-[0_0_40px_rgba(249,115,22,0.7)]"
                  >
                    <Check size={40} strokeWidth={3} />
                  </motion.div>

                  <h2 className="font-display text-3xl font-semibold tracking-tightest">It's yours! 🔥</h2>
                  <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-white/70">
                    Your <strong className="text-orange-300">{offer.percent}% discount</strong> is unlocked and will be applied
                    automatically on your <strong className="text-orange-300">next order</strong> — use it within {offer.validDays} days.
                  </p>

                  <div className="mx-auto mt-6 w-fit rounded-xl border border-dashed border-orange-400/60 bg-orange-500/10 px-6 py-3">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-orange-300/80">Your code</p>
                    <p className="mt-0.5 font-mono text-2xl font-semibold tracking-widest text-amber-300">{offer.code}</p>
                  </div>

                  <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-white/50">
                    <Truck size={13} /> One order · valid for {offer.validDays} days
                  </p>

                  <button
                    onClick={() => { closePopup(); navigate('/products') }}
                    className={`mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full py-4 text-base font-bold text-white shadow-[0_0_30px_rgba(249,115,22,0.55)] ${FIRE_BG}`}
                  >
                    <ShoppingBag size={18} /> Start shopping
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
