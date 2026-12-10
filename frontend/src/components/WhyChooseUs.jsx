import { motion } from 'framer-motion'
import { Brain, ShieldCheck, Truck, MessageCircle } from 'lucide-react'

const points = [
  {
    icon: Brain,
    title: 'Understands intent',
    body: 'Natural-language search reads what you actually mean, across every seller\u2019s catalog at once.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified sellers',
    body: 'Every store on Apex is reviewed before listing, with ratings that reflect real buyer history.',
  },
  {
    icon: Truck,
    title: 'Tracked, end to end',
    body: 'Live courier tracking from checkout to your door, synced in real time.',
  },
  {
    icon: MessageCircle,
    title: 'AI support, 24/7',
    body: 'Order questions, return policy, product comparisons — answered instantly, day or night.',
  },
]

export default function WhyChooseUs() {
  return (
    <section className="bg-ink dark:bg-white/[0.02] text-paper dark:text-paper py-24">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <h2 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest max-w-lg">
          Built different, on purpose.
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mt-14">
          {points.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
            >
              <div className="h-11 w-11 rounded-xl bg-signal/15 border border-signal/30 flex items-center justify-center mb-5">
                <p.icon size={19} strokeWidth={1.6} className="text-signal-glow" />
              </div>
              <h3 className="font-medium text-lg">{p.title}</h3>
              <p className="text-sm text-white/60 mt-2 leading-relaxed">{p.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
