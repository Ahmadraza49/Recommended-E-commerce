import { Link } from 'react-router-dom'
import { Sparkles, Store, ShieldCheck, ArrowRight } from 'lucide-react'

const points = [
  {
    icon: Sparkles,
    title: 'Smart discovery',
    text: 'AI-powered search and a recommendation engine that learns from real orders, so buyers find what they need faster.',
  },
  {
    icon: Store,
    title: 'Open to every seller',
    text: 'Anyone can open a store, list products and manage orders from one simple seller dashboard.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe by design',
    text: 'Verified sellers, secure sign-in with OTP, and server-checked prices and stock on every order.',
  },
]

export default function About() {
  return (
    <div className="pt-32 pb-24 mx-auto max-w-3xl px-6">
      <p className="font-mono text-sm text-signal mb-4">About</p>
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-5">About Apex</h1>
      <p className="text-slate-550 dark:text-slate-450 leading-relaxed mb-4">
        Apex is a multi-vendor online marketplace built for Pakistan. Independent sellers list their products,
        buyers shop across many stores in one place, and the platform helps each buyer see the products that suit
        them best.
      </p>
      <p className="text-slate-550 dark:text-slate-450 leading-relaxed mb-12">
        It covers twelve categories, from electronics and fashion to home, books and automotive, with cash on delivery
        and a store page for every seller.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
        {points.map((p) => (
          <div key={p.title} className="rounded-2xl border border-slate-150 dark:border-white/10 p-5">
            <span className="h-9 w-9 rounded-xl bg-signal/10 text-signal flex items-center justify-center mb-4">
              <p.icon size={17} />
            </span>
            <p className="text-sm font-medium mb-1.5">{p.title}</p>
            <p className="text-xs text-slate-550 dark:text-slate-450 leading-relaxed">{p.text}</p>
          </div>
        ))}
      </div>

      <h2 className="font-display font-semibold text-xl tracking-tightest mb-3">Who built it</h2>
      <p className="text-slate-550 dark:text-slate-450 leading-relaxed mb-10">
        Apex was designed and built by Ahmad Raza at the Islamia University of Bahawalpur as a full-stack project
        using React, Node.js, Express and MongoDB.
      </p>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/products"
          className="inline-flex items-center gap-2 rounded-full bg-ink text-paper dark:bg-paper dark:text-ink px-5 py-2.5 text-sm font-medium"
        >
          Start shopping <ArrowRight size={15} />
        </Link>
        <Link
          to="/sell/start"
          className="inline-flex items-center gap-2 rounded-full border border-slate-150 dark:border-white/15 px-5 py-2.5 text-sm font-medium"
        >
          Become a seller
        </Link>
      </div>
    </div>
  )
}
