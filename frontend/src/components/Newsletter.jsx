import { useState } from 'react'
import { ArrowRight, Check, Loader2 } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'

export default function Newsletter() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle | loading | done
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || status === 'loading') return
    setStatus('loading')
    setError('')
    try {
      const { data } = await api.post('/newsletter/subscribe', { email })
      setMessage(data.message)
      setStatus('done')
    } catch (err) {
      setError(getErrorMessage(err))
      setStatus('idle')
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-6 lg:px-10 pb-24">
      <div className="relative overflow-hidden rounded-3xl border border-slate-150 dark:border-white/10 bg-slate-150/30 dark:bg-white/[0.03] px-8 py-14 sm:px-16 sm:py-16 text-center">
        <div className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 h-64 w-64 rounded-full bg-signal/15 blur-[100px]" />
        <h2 className="relative font-display font-semibold text-3xl sm:text-4xl tracking-tightest">
          Get first access to drops
        </h2>
        <p className="relative text-slate-550 dark:text-slate-450 mt-3 max-w-md mx-auto">
          One email a week. New sellers, flash sales, and things the algorithm thinks you’ll like.
        </p>

        <form onSubmit={handleSubmit} className="relative mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <input
            id="newsletter-email"
            type="email"
            required
            placeholder="you@email.com"
            value={email}
            disabled={status === 'done'}
            onChange={(e) => { setEmail(e.target.value); setError('') }}
            className="w-full sm:flex-1 px-4 py-3 rounded-full border border-slate-150 dark:border-white/15 bg-paper dark:bg-ink text-sm focus-ring outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={status !== 'idle'}
            className="w-full sm:w-auto shrink-0 px-6 py-3 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors flex items-center justify-center gap-1.5 focus-ring disabled:cursor-default"
          >
            {status === 'loading' && <>Subscribing <Loader2 size={15} className="animate-spin" /></>}
            {status === 'done' && <>Subscribed <Check size={15} /></>}
            {status === 'idle' && <>Subscribe <ArrowRight size={15} /></>}
          </button>
        </form>

        {/* feedback line under the form */}
        {status === 'done' && <p className="relative mt-4 text-sm text-emerald-600 dark:text-emerald-400">{message}</p>}
        {error && <p className="relative mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
    </section>
  )
}