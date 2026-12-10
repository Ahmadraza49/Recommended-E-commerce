import { Link } from 'react-router-dom'
import { MessageCircle, Store, Package, Mail } from 'lucide-react'
import InfoPage from '../components/InfoPage'

// Public support address shown on the page (empty string hides it).
const CONTACT_EMAIL = 'ahmadraza.dev02@gmail.com'

const ways = [
  {
    icon: MessageCircle,
    title: 'Ask the assistant',
    text: 'Use the chat button at the bottom right of any page for quick help with products, orders and how things work.',
  },
  {
    icon: Package,
    title: 'Question about an order',
    text: 'Open Orders to see the status and tracking ID. You can cancel an order there while it is pending or confirmed.',
    to: '/orders',
    cta: 'Go to Orders',
  },
  {
    icon: Store,
    title: 'Question about a product',
    text: 'Each product belongs to a seller. Open the seller store page from the product to reach them.',
    to: '/products',
    cta: 'Browse products',
  },
]

export default function Contact() {
  return (
    <InfoPage
      eyebrow="Support"
      title="Contact us"
      intro="The fastest way to get help is one of the options below."
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {ways.map((w) => (
          <div key={w.title} className="rounded-2xl border border-slate-150 dark:border-white/10 p-5 flex flex-col">
            <span className="h-9 w-9 rounded-xl bg-signal/10 text-signal flex items-center justify-center mb-4">
              <w.icon size={17} />
            </span>
            <p className="text-sm font-medium mb-1.5">{w.title}</p>
            <p className="text-xs text-slate-550 dark:text-slate-450 leading-relaxed flex-1">{w.text}</p>
            {w.to && (
              <Link to={w.to} className="text-xs text-signal mt-3 hover:underline">
                {w.cta}
              </Link>
            )}
          </div>
        ))}
      </div>

      {CONTACT_EMAIL && (
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="inline-flex items-center gap-2 rounded-full border border-slate-150 dark:border-white/15 px-5 py-2.5 text-sm font-medium mb-10"
        >
          <Mail size={15} /> {CONTACT_EMAIL}
        </a>
      )}

      <p className="text-sm text-slate-550 dark:text-slate-450">
        Looking for answers first? See the <Link to="/help" className="text-signal hover:underline">Help center</Link>.
        Apex was built by Ahmad Raza, Islamia University of Bahawalpur.
      </p>
    </InfoPage>
  )
}
