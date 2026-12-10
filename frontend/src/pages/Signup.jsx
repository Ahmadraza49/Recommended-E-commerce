import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sparkles, Store, ShieldCheck } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import Logo from '../components/Logo'
import GoogleSignInButton from '../components/GoogleSignInButton'

const PERKS = [
  { icon: Store, text: 'Open your own store and start selling in minutes' },
  { icon: Sparkles, text: 'AI tools built in — smart search, recommendations, insights' },
  { icon: ShieldCheck, text: 'Buyer protection on every order' },
]

export default function Signup() {
  const navigate = useNavigate()
  const register = useAuthStore((s) => s.register)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'buyer' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const res = await register(form)
    setSubmitting(false)
    // The account is only activated once the emailed code is entered (proves the address is real).
    // After that the verify page sends sellers to onboarding and buyers home.
    if (res.success) navigate('/verify-otp', { state: { email: res.email, emailSent: res.emailSent } })
    else setError(res.message)
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex relative flex-col justify-between bg-ink text-paper p-12 overflow-hidden">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background: 'radial-gradient(60% 50% at 80% 10%, rgba(46,92,255,0.55), transparent), radial-gradient(50% 40% at 10% 90%, rgba(124,156,255,0.35), transparent)',
          }}
        />
        <Link to="/" className="relative z-10 inline-block w-fit" aria-label="Apex home">
          <Logo variant="light" />
        </Link>

        <div className="relative z-10">
          <p className="font-display font-semibold text-4xl leading-tight tracking-tightest max-w-md">
            Join the marketplace built for buyers and sellers alike.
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

          <h1 className="font-display font-semibold text-3xl tracking-tightest">Create account</h1>
          <p className="text-sm text-slate-550 dark:text-slate-450 mt-2">
            Already have one? <Link to="/login" className="text-signal hover:underline">Sign in</Link>
          </p>

          <form onSubmit={handleSubmit} className="space-y-4 mt-7">
            {error && (
              <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div>
              <label className="text-sm font-medium block mb-1.5">Full name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm"
                placeholder="Ahmad Raza"
              />
            </div>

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
              <label className="text-sm font-medium block mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm"
                placeholder="At least 6 characters"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">I want to</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { v: 'buyer', l: 'Shop on Apex' },
                  { v: 'seller', l: 'Sell on Apex' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.v}
                    onClick={() => setForm({ ...form, role: opt.v })}
                    className={`px-4 py-3 rounded-xl border text-sm font-medium transition-colors focus-ring ${
                      form.role === opt.v
                        ? 'border-signal bg-signal/10 text-signal'
                        : 'border-slate-150 dark:border-white/15'
                    }`}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60 focus-ring"
            >
              {submitting ? 'Creating account…' : 'Create account'}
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
