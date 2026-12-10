import { Link } from 'react-router-dom'
import { ArrowLeft, Search } from 'lucide-react'

// Catch-all for unknown URLs (route path="*" in App.jsx)
export default function NotFound() {
  return (
    <div className="pt-40 pb-32 mx-auto max-w-xl px-6 text-center">
      <p className="font-mono text-sm text-signal mb-4">404</p>
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-4">
        This page doesn't exist.
      </h1>
      <p className="text-slate-550 dark:text-slate-450 mb-10">
        The link may be broken, or the page may have been moved.
      </p>
      <div className="flex items-center justify-center gap-3 flex-wrap">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full bg-ink text-paper dark:bg-paper dark:text-ink px-5 py-2.5 text-sm font-medium"
        >
          <ArrowLeft size={15} /> Back to home
        </Link>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 rounded-full border border-slate-150 dark:border-white/15 px-5 py-2.5 text-sm font-medium"
        >
          <Search size={15} /> Browse products
        </Link>
      </div>
    </div>
  )
}
