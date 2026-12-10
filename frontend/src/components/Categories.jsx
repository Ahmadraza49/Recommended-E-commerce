import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { CATEGORIES } from '../lib/categories'

export default function Categories() {
  return (
    <section className="mx-auto max-w-7xl px-6 lg:px-10 py-20">
      <div className="flex items-end justify-between mb-10">
        <h2 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest">
          Browse the range
        </h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {CATEGORIES.map((c, i) => (
          <motion.div
            key={c.name}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.04, duration: 0.5 }}
          >
            <Link
              to={`/products?category=${encodeURIComponent(c.name)}`}
              className="group flex flex-col items-start gap-4 rounded-2xl border border-slate-150 dark:border-white/10 p-5 hover:border-signal hover:shadow-[0_10px_30px_-12px_rgba(46,92,255,0.35)] transition-all focus-ring h-full"
            >
              <div className="h-10 w-10 rounded-xl bg-slate-150/60 dark:bg-white/5 flex items-center justify-center group-hover:bg-signal/10 transition-colors">
                <c.icon size={19} strokeWidth={1.6} className="text-ink dark:text-paper group-hover:text-signal transition-colors" />
              </div>
              <p className="text-sm font-medium leading-tight">{c.name}</p>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
