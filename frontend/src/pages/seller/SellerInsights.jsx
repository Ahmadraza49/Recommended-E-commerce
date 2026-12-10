import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import api, { getErrorMessage } from '../../lib/api'

export default function SellerInsights() {
  const [insights, setInsights] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/ai/seller-insights')
      .then(({ data }) => setInsights(data.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="flex items-center gap-2 font-display font-semibold text-2xl sm:text-3xl tracking-tightest mb-8">
        <Sparkles size={22} className="text-signal" /> AI Insights
      </h1>

      <div className="max-w-2xl rounded-2xl border border-signal/20 bg-signal/5 p-6">
        {loading ? (
          <p className="text-sm text-slate-550 dark:text-slate-450">Analyzing your store's performance…</p>
        ) : error ? (
          <p className="text-sm text-red-500">{error}</p>
        ) : (
          <div className="text-sm whitespace-pre-line leading-relaxed">{insights}</div>
        )}
      </div>
    </div>
  )
}
