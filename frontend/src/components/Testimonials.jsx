import { motion } from 'framer-motion'
import { Quote, Star, ShoppingBag, Store } from 'lucide-react'

// Sample testimonials for the demo site.
const quotes = [
  {
    text: 'I typed what I actually needed instead of guessing keywords, and it found the right laptop in seconds.',
    name: 'Hamza I.',
    role: 'Lahore',
    type: 'Buyer',
    rating: 5,
  },
  {
    text: 'Store analytics finally tell me what to restock before I run out, not after.',
    name: 'Sana R.',
    role: 'Home & Living',
    type: 'Seller',
    rating: 5,
  },
  {
    text: 'Order tracking is the first one that’s actually accurate down to the hour.',
    name: 'Bilal K.',
    role: 'Karachi',
    type: 'Buyer',
    rating: 5,
  },
  {
    text: 'The suggestions under each product were spot on. I found two things I would never have searched for.',
    name: 'Ayesha M.',
    role: 'Islamabad',
    type: 'Buyer',
    rating: 5,
  },
  {
    text: 'Opening my store took one evening. The AI wrote my product descriptions and orders started the same week.',
    name: 'Usman T.',
    role: 'Electronics',
    type: 'Seller',
    rating: 4,
  },
  {
    text: 'Cash on delivery, free shipping over Rs 5,000 and flash sales that are real. I keep coming back.',
    name: 'Fatima Z.',
    role: 'Bahawalpur',
    type: 'Buyer',
    rating: 5,
  },
]

const initials = (name) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)

export default function Testimonials() {
  return (
    <section className="relative mx-auto max-w-7xl px-6 lg:px-10 py-24">
      {/* soft glow behind the grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-24 mx-auto h-72 max-w-3xl rounded-full bg-signal/10 blur-3xl"
      />

      <div className="relative text-center max-w-2xl mx-auto mb-14">
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-150 dark:border-white/10 px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider text-signal mb-5">
          <Star size={12} className="fill-signal" /> Loved by buyers and sellers
        </span>
        <h2 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest">
          What people are saying
        </h2>
        <p className="text-slate-550 dark:text-slate-450 mt-4">
          Real shoppers and store owners on Apex, in their own words.
        </p>
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {quotes.map((q, i) => (
          <motion.figure
            key={q.name}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: (i % 3) * 0.1, duration: 0.5 }}
            whileHover={{ y: -6 }}
            className="group relative flex flex-col rounded-2xl border border-slate-150 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] backdrop-blur p-7 transition-colors hover:border-signal hover:shadow-[0_18px_40px_-18px_rgba(46,92,255,0.4)]"
          >
            <Quote
              size={34}
              strokeWidth={1.4}
              className="absolute right-6 top-6 text-signal/15 group-hover:text-signal/30 transition-colors"
            />

            <div className="flex gap-0.5 mb-4" aria-label={`${q.rating} out of 5 stars`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={15}
                  className={n <= q.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-white/20'}
                />
              ))}
            </div>

            <blockquote className="text-[15px] leading-relaxed flex-1">&ldquo;{q.text}&rdquo;</blockquote>

            <figcaption className="mt-7 pt-5 border-t border-slate-150 dark:border-white/10 flex items-center gap-3">
              <span className="h-11 w-11 rounded-full bg-gradient-to-br from-signal to-purple-500 text-white text-sm font-semibold flex items-center justify-center shrink-0">
                {initials(q.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{q.name}</span>
                <span className="block text-xs text-slate-550 dark:text-slate-450 truncate">{q.role}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium rounded-full px-2.5 py-1 ${
                  q.type === 'Seller'
                    ? 'bg-purple-500/10 text-purple-500'
                    : 'bg-signal/10 text-signal'
                }`}
              >
                {q.type === 'Seller' ? <Store size={12} /> : <ShoppingBag size={12} />}
                {q.type}
              </span>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  )
}
