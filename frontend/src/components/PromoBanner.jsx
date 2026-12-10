import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Zap, Store, Truck } from 'lucide-react'

const SLIDES = [
  {
    icon: Zap,
    eyebrow: "Today's flash sale",
    title: 'Up to 40% off electronics',
    to: '/products?category=Electronics',
    cta: 'Shop the deal',
    tone: 'bg-signal text-white',
  },
  {
    icon: Store,
    eyebrow: 'For sellers',
    title: 'Open your store on Apex — free for your first 90 days',
    to: '/sell/start',
    cta: 'Start selling',
    tone: 'bg-ink dark:bg-white/10 text-paper dark:text-paper',
  },
  {
    icon: Truck,
    eyebrow: 'Nationwide delivery',
    title: 'Free shipping on every order over Rs. 5,000',
    to: '/products',
    cta: 'Browse products',
    tone: 'bg-slate-150 dark:bg-white/5 text-ink dark:text-paper',
  },
]

export default function PromoBanner() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 5000)
    return () => clearInterval(interval)
  }, [])

  const slide = SLIDES[index]

  return (
    <section className="mx-auto max-w-7xl px-6 lg:px-10 -mt-6 mb-4">
      <div className="relative h-24 sm:h-20 rounded-2xl overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.4 }}
            className={`absolute inset-0 flex items-center justify-between px-6 sm:px-8 ${slide.tone}`}
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="hidden sm:flex h-10 w-10 shrink-0 rounded-full bg-white/15 items-center justify-center">
                <slide.icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-wider opacity-75">{slide.eyebrow}</p>
                <p className="text-sm sm:text-base font-medium truncate">{slide.title}</p>
              </div>
            </div>
            <Link
              to={slide.to}
              className="shrink-0 text-xs sm:text-sm font-medium px-3.5 sm:px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors whitespace-nowrap"
            >
              {slide.cta}
            </Link>
          </motion.div>
        </AnimatePresence>

        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-1 rounded-full transition-all ${i === index ? 'w-5 bg-white/90' : 'w-1.5 bg-white/40'}`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
