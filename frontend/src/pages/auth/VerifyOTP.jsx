import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MailCheck, AlertTriangle, Loader2 } from 'lucide-react'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'

const RESEND_SECONDS = 60

// Last step of signing up: the account only becomes usable after the code from the email is entered.
export default function VerifyOTP() {
  const navigate = useNavigate()
  const location = useLocation()
  const verifyEmail = useAuthStore((s) => s.verifyEmail)
  const email = location.state?.email || ''
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [emailSent, setEmailSent] = useState(location.state?.emailSent !== false)
  const [submitting, setSubmitting] = useState(false)
  const [cooldown, setCooldown] = useState(RESEND_SECONDS)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  // opened directly with no signup behind it
  if (!email) return <Navigate to="/signup" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (otp.length !== 6) return setError('Enter the 6-digit code from your email.')
    setSubmitting(true)
    const res = await verifyEmail(email, otp)
    setSubmitting(false)
    if (!res.success) return setError(res.message)
    // new sellers go straight to creating their store, everyone else lands on the home page
    // (where the welcome offer pops up)
    navigate(res.user.role === 'seller' ? '/sell/start' : location.state?.from || '/', { replace: true })
  }

  const resend = async () => {
    setInfo('')
    setError('')
    try {
      const { data } = await api.post('/auth/send-otp', { email })
      setEmailSent(data.emailSent !== false)
      setInfo('A new code has been sent.')
      setCooldown(RESEND_SECONDS)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend the code')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-24">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
        <Link to="/" className="font-display font-semibold text-xl tracking-tightest">
          Apex<span className="text-signal">.</span>
        </Link>

        <div className="mt-8 mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-signal/10">
          <MailCheck size={20} className="text-signal" />
        </div>
        <h1 className="font-display font-semibold text-3xl tracking-tightest">Verify your email</h1>
        <p className="mt-2 text-sm text-slate-550 dark:text-slate-450">
          We sent a 6-digit code to <span className="font-medium break-all">{email}</span>. Enter it to finish creating your
          account. It expires in 10 minutes.
        </p>

        {!emailSent && (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>We couldn't send the email just now. Check the address, then tap “Resend code” in a moment.</span>
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-500">{error}</p>
          )}
          {info && !error && (
            <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-600">{info}</p>
          )}

          <input
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            className="w-full rounded-xl border border-slate-150 bg-transparent px-4 py-3 text-center font-mono text-xl tracking-[0.5em] outline-none focus-ring dark:border-white/15"
            placeholder="000000"
          />

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 font-medium text-paper transition-colors hover:bg-signal focus-ring disabled:opacity-60 dark:bg-paper dark:text-ink dark:hover:bg-signal dark:hover:text-paper"
          >
            {submitting && <Loader2 size={15} className="animate-spin" />}
            {submitting ? 'Verifying…' : 'Verify and continue'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <button
            onClick={resend}
            disabled={cooldown > 0}
            className="text-signal hover:underline disabled:no-underline disabled:opacity-60"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </button>
          <Link to="/signup" className="text-slate-550 hover:text-signal dark:text-slate-450">
            Wrong email?
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
