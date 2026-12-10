import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, Sparkles, Truck } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import Logo from '../components/Logo'
import GoogleSignInButton from '../components/GoogleSignInButton'

const PERKS = [
  { icon: Sparkles, text: 'AI-powered recommendations tailored to you' },
  { icon: Truck, text: 'Fast, tracked delivery nationwide' },
  { icon: ShieldCheck, text: 'Secure checkout, every time' },
]

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useAuthStore((s) => s.login)
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const res = await login(form)
    setSubmitting(false)
    if (res.success) navigate(location.state?.from || '/')
    else if (res.needsVerification) navigate('/verify-otp', { state: { email: res.email, emailSent: res.emailSent, from: location.state?.from } })
    else setError(res.message)
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex relative flex-col justify-between bg-ink text-paper p-12 overflow-hidden">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background: 'radial-gradient(60% 50% at 20% 10%, rgba(46,92,255,0.55), transparent), radial-gradient(50% 40% at 90% 90%, rgba(124,156,255,0.35), transparent)',
          }}
        />
        <Link to="/" className="relative z-10 inline-block w-fit" aria-label="Apex home">
          <Logo variant="light" />
        </Link>

        <div className="relative z-10">
          <p className="font-display font-semibold text-4xl leading-tight tracking-tightest max-w-md">
            The marketplace that understands what you're looking for.
          </p>
          <div className="mt-10 space-y-4">
            {PERKS.map((p) => (
              <div key={p.text} className="flex items-center gap-3 text-sm text-paper/80">
                <span className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <p.icon size={15} />
                </span>
                {p.text}
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-paper/50 font-mono">© {new Date().getFullYear()} Apex. All rights reserved.</p>
      </div>

      {/* Form panel */}
      <div className="flex min-w-0 items-center justify-center px-6 py-16 sm:py-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm"
        >
          <Link to="/" className="lg:hidden inline-block mb-8">
            <Logo />
          </Link>

          <h1 className="font-display font-semibold text-3xl tracking-tightest">Welcome back</h1>
          <p className="text-sm text-slate-550 dark:text-slate-450 mt-2">
            New here? <Link to="/signup" className="text-signal hover:underline">Create an account</Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {error && (
              <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div>
              <label className="text-sm font-medium block mb-1.5">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm"
                placeholder="you@email.com"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium">Password</label>
                <Link to="/forgot-password" className="text-xs text-signal hover:underline">Forgot?</Link>
              </div>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60 focus-ring"
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-slate-150 dark:bg-white/10" />
            <span className="text-xs text-slate-450 font-mono">OR</span>
            <div className="h-px flex-1 bg-slate-150 dark:bg-white/10" />
          </div>

          <GoogleSignInButton onError={setError} />
        </motion.div>
      </div>
    </div>
  )
}
