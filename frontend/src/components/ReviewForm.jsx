import { useState } from 'react'
import { Star } from 'lucide-react'
import api from '../lib/api'

export default function ReviewForm({ productId, onDone }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!rating) {
      setError('Please tap the stars to give a rating')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await api.post(`/products/${productId}/reviews`, { rating, comment })
      setDone(true)
      onDone?.()
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit your review')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) return <p className="text-sm text-emerald-600">Thanks! Your review has been posted.</p>

  return (
    <form onSubmit={submit} className="space-y-3">
      {error && (
        <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
      )}

      <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            className="p-0.5"
          >
            <Star
              size={22}
              className={n <= (hover || rating) ? 'fill-signal text-signal' : 'text-slate-450'}
            />
          </button>
        ))}
        {rating > 0 && <span className="text-xs text-slate-550 dark:text-slate-450 ml-2">{rating} / 5</span>}
      </div>

      <textarea
        required
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="How was the product? Quality, delivery, value for money…"
        className="w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm resize-none"
      />

      <button
        type="submit"
        disabled={submitting}
        className="px-6 py-2.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
      >
        {submitting ? 'Posting…' : 'Post review'}
      </button>
    </form>
  )
}