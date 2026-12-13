import { useEffect, useRef, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sparkles, Star, Search } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'

export default function SmartSearch() {
  const [params, setParams] = useSearchParams()
  const urlQuery = params.get('q') || ''
  const [query, setQuery] = useState(urlQuery)
  const [results, setResults] = useState(null)
  const [filters, setFilters] = useState(null)
  const [tier, setTier] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const lastRun = useRef('')

  const search = async (text) => {
    const q = text.trim()
    if (!q) return
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/ai/smart-search', { query: q })
      setResults(data.data)
      setFilters(data.parsedFilters)
      setTier(data.tier || 1)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // runs when the page opens (or the URL changes) with ?q=...
  // e.g. from the navbar's "Ask Apex AI" row. The ref stops the same query
  // from running twice (React dev mode runs effects twice).
  useEffect(() => {
    if (urlQuery && lastRun.current !== urlQuery) {
      lastRun.current = urlQuery
      setQuery(urlQuery)
      search(urlQuery)
    }
  }, [urlQuery])

  const onSubmit = (e) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    if (q === urlQuery) search(q) // same text again — just re-run it
    else setParams({ q }) // new text — the effect above runs the search
  }

  return (
    <div className="pt-28 pb-24 mx-auto max-w-5xl px-6 lg:px-10">
      <div className="flex items-center gap-2 text-signal text-sm font-mono mb-3">
        <Sparkles size={14} /> AI SMART SEARCH
      </div>
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-8">
        Tell us what you need
      </h1>

      <form onSubmit={onSubmit} className="relative mb-10">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-450" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. I need a gaming laptop under Rs 200,000"
          className="w-full pl-11 pr-28 py-4 rounded-full border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
        >
          {loading ? 'Thinking…' : 'Search'}
        </button>
      </form>

      {error && <p className="text-sm text-red-500 mb-8">{error}</p>}

      {filters && (
        <div className="flex flex-wrap gap-2 mb-8">
          {filters.category && (
            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-signal/10 text-signal">{filters.category}</span>
          )}
          {(filters.minPrice || filters.maxPrice) && (
            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-signal/10 text-signal">
              {filters.minPrice ? formatPrice(filters.minPrice) : 'Rs 0'} – {filters.maxPrice ? formatPrice(filters.maxPrice) : '∞'}
            </span>
          )}
          {filters.brand && (
            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-signal/10 text-signal">{filters.brand}</span>
          )}
        </div>
      )}

      {results && (
        <>
          <p className="text-sm text-slate-550 dark:text-slate-450 mb-2">{results.length} matches</p>
          {tier > 1 && (
            <p className="mb-6 inline-block rounded-lg bg-signal/10 px-3 py-1.5 text-xs text-signal">
              {tier === 4
                ? 'We couldn’t find anything like that, so here are popular products instead.'
                : 'No exact match — showing similar products.'}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {results.map((p, i) => (
              <motion.div key={p._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Link to={`/products/${p.slug}`} className="group block rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10 hover:shadow-lg transition-all">
                  <div className="aspect-square overflow-hidden bg-slate-150/40 dark:bg-white/5">
                    <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-slate-550 dark:text-slate-450 font-mono truncate">{p.store?.name}</p>
                    <p className="text-sm font-medium mt-1 truncate">{p.name}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-mono text-sm">{formatPrice(p.discountPrice || p.price)}</span>
                      <span className="flex items-center gap-1 text-xs text-slate-550 dark:text-slate-450">
                        <Star size={12} className="fill-signal text-signal" /> {p.numReviews > 0 ? p.rating.toFixed(1) : 'New'}
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}