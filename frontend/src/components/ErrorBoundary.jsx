import { Component } from 'react'

// Catches a crash inside any page so the visitor sees a friendly message instead of a blank screen.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('Page crashed:', error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6">
        <h1 className="font-display font-semibold text-3xl tracking-tightest">Something went wrong</h1>
        <p className="mt-3 text-sm text-slate-550 dark:text-slate-450 max-w-sm">
          This page hit an unexpected problem. Reloading usually fixes it.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => window.location.reload()}
            className="rounded-full bg-ink dark:bg-paper text-paper dark:text-ink px-6 py-3 text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors"
          >
            Reload page
          </button>
          <a
            href="/"
            className="rounded-full border border-slate-150 dark:border-white/15 px-6 py-3 text-sm font-medium"
          >
            Go home
          </a>
        </div>
      </div>
    )
  }
}
