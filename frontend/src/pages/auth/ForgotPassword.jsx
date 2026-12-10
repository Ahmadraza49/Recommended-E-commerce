import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check, MailCheck, Loader2 } from 'lucide-react'
import api from '../../lib/api'

const inputCls =
  'w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm'
const RESEND_SECONDS = 60
const btnCls =
  'w-full py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60 focus-ring inline-flex items-center justify-center gap-2'

// Three steps on one page: enter email -> enter the emailed code + a new password -> done.
export default function ForgotPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState('email') // email | code | done
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  // counts down the "resend" lock (matches the 60s server-side cooldown)
  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const requestCode = async (e) => {
    e?.preventDefault()
    setError('')
    setInfo('')
    setSubmitting(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setStep('code')
      setInfo('A new code was sent.')
      setCooldown(RESEND_SECONDS)
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const resetPassword = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit code from your email.')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    if (password !== confirm) return setError('The two passwords do not match.')

    setSubmitting(true)
    try {
      await api.put('/auth/reset-password', { email, code: code.trim(), password })
      setStep('done')
      setTimeout(() => navigate('/login'), 2200)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset your password')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-24">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
        <Link to="/" className="font-display font-semibold text-xl tracking-tightest">
          Apex<span className="text-signal">.</span>
        </Link>

        {step === 'email' && (
          <>
            <h1 className="font-display font-semibold text-3xl tracking-tightest mt-8">Reset password</h1>
            <p className="text-sm text-slate-550 dark:text-slate-450 mt-2">
              Enter your account email and we'll send you a 6-digit verification code.
            </p>

            <form onSubmit={requestCode} className="mt-8 space-y-4">
              {error && (
                <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                placeholder="you@email.com"
              />
              <button type="submit" disabled={submitting} className={btnCls}>
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {submitting ? 'Sending…' : 'Send code'}
              </button>
            </form>

            <Link to="/login" className="inline-block mt-6 text-sm text-slate-550 dark:text-slate-450 hover:text-signal">
              ← Back to sign in
            </Link>
          </>
        )}

        {step === 'code' && (
          <>
            <div className="h-11 w-11 rounded-full bg-signal/10 flex items-center justify-center mt-8 mb-5">
              <MailCheck size={20} className="text-signal" />
            </div>
            <h1 className="font-display font-semibold text-2xl tracking-tightest">Check your email</h1>
            <p className="text-sm text-slate-550 dark:text-slate-450 mt-2">
              If an account exists for <span className="font-medium break-all">{email}</span>, we sent a 6-digit code. It
              expires in 10 minutes.
            </p>

            <form onSubmit={resetPassword} className="mt-7 space-y-4">
              {error && (
                <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
              )}
              {info && !error && (
                <p className="text-sm text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">{info}</p>
              )}
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className={`${inputCls} text-center font-mono text-xl tracking-[0.4em]`}
                placeholder="------"
              />
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputCls}
                placeholder="New password"
              />
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputCls}
                placeholder="Confirm new password"
              />
              <button type="submit" disabled={submitting} className={btnCls}>
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {submitting ? 'Updating…' : 'Reset password'}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={requestCode}
                disabled={submitting || cooldown > 0}
                className="text-signal hover:underline disabled:opacity-60 disabled:no-underline"
              >
                {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
              </button>
              <button
                type="button"
                onClick={() => { setStep('email'); setError(''); setInfo(''); setCode('') }}
                className="text-slate-550 dark:text-slate-450 hover:text-signal"
              >
                Use a different email
              </button>
            </div>
          </>
        )}

        {step === 'done' && (
          <div className="mt-8">
            <div className="h-11 w-11 rounded-full bg-emerald-500/10 flex items-center justify-center mb-5">
              <Check size={20} className="text-emerald-600" />
            </div>
            <h1 className="font-display font-semibold text-2xl tracking-tightest">Password updated</h1>
            <p className="text-sm text-slate-550 dark:text-slate-450 mt-2">Taking you to sign in…</p>
            <Link to="/login" className="inline-block mt-6 text-sm text-signal hover:underline">
              Sign in now
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  )
}
