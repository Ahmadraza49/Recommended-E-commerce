import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import AISearchDemo from './AISearchDemo'
import HeroBackground from './HeroBackground'

export default function Hero() {
  return (
    <section className="relative grain overflow-hidden pt-32 pb-24 lg:pt-44 lg:pb-32">
      <HeroBackground />

      <div className="relative mx-auto max-w-7xl px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-slate-150 dark:border-white/10 bg-white/50 dark:bg-white/5 backdrop-blur px-3.5 py-1.5 text-xs font-mono text-slate-550 dark:text-slate-450 mb-8"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-signal" />
            Now shopping smarter across 12 categories
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="font-display font-semibold leading-[0.95] tracking-tightest text-5xl sm:text-6xl lg:text-7xl"
          >
            Tell it what
            <br />
            you need.
            <br />
            <span className="text-signal">Not what to type.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mt-7 text-lg text-slate-550 dark:text-slate-450 max-w-md"
          >
            Apex reads intent, not just keywords — matching you to the right
            product from thousands of independent sellers, instantly.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Link
              to="/products"
              className="px-6 py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors focus-ring"
            >
              Start shopping
            </Link>
            <Link
              to="/sell/start"
              className="px-6 py-3.5 rounded-full border border-slate-150 dark:border-white/15 bg-white/40 dark:bg-transparent backdrop-blur font-medium hover:border-signal hover:text-signal transition-colors focus-ring"
            >
              Sell on Apex
            </Link>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.25 }}
          className="flex justify-center lg:justify-end"
        >
          <AISearchDemo />
        </motion.div>
      </div>
    </section>
  )
}