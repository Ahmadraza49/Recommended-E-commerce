import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import InfoPage from '../components/InfoPage'

const faqs = [
  {
    q: 'How do I place an order?',
    a: 'Add products to your cart, open the cart, then choose Checkout. Enter your delivery details, pick a payment method and confirm. You need to be signed in.',
  },
  {
    q: 'Which payment methods can I use?',
    a: 'Cash on delivery is available and is the method to use today. JazzCash, EasyPaisa and card are shown at checkout as "Soon" because online payment is not connected yet.',
  },
  {
    q: 'How much is delivery?',
    a: 'Delivery is Rs 250. Orders above Rs 5,000 get free delivery.',
  },
  {
    q: 'How do I track my order?',
    a: 'Open Orders from your account. Each order shows its tracking ID and current status: pending, confirmed, shipped, out for delivery or delivered.',
  },
  {
    q: 'Can I cancel an order?',
    a: 'Yes, while it is still pending or confirmed. Open the order and choose cancel. Once an order has shipped it can no longer be cancelled. Stock is returned to the seller when you cancel.',
  },
  {
    q: 'Can I return an order?',
    a: 'Yes, within 14 days of delivery. Open the delivered order, choose Return an item, pick a reason and send the request. The seller reviews it and replies on the same page. If it is approved, the courier collects the item and your refund is processed once it reaches the seller. Cash on delivery refunds are handled by the seller or support.',
  },
  {
    q: 'How do coupons work?',
    a: 'Enter a coupon code at checkout. A coupon must be active, not expired, meet its minimum order amount and can be used once per account.',
  },
  {
    q: 'I forgot my password.',
    a: 'On the sign-in page choose Forgot password, enter your email and follow the link we send you.',
  },
  {
    q: 'How do I sell on Apex?',
    a: 'Sign up as a seller or choose Become a seller, set up your store, then add products from the seller dashboard. An admin can verify your store.',
  },
  {
    q: 'How does the AI assistant help?',
    a: 'The chat assistant and smart search understand plain sentences like "a gift under 5000". AI answers can be wrong, so check product details before you buy.',
  },
]

export default function Help() {
  return (
    <InfoPage
      eyebrow="Support"
      title="Help center"
      intro="Quick answers to the questions we hear most. You can also ask the chat assistant at the bottom of any page."
    >
      <div className="rounded-2xl border border-slate-150 dark:border-white/10 divide-y divide-slate-150 dark:divide-white/10">
        {faqs.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-sm font-medium">
              {f.q}
              <ChevronDown size={16} className="shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="text-sm text-slate-550 dark:text-slate-450 leading-relaxed mt-3">{f.a}</p>
          </details>
        ))}
      </div>

      <p className="text-sm text-slate-550 dark:text-slate-450 mt-8">
        Still stuck? Visit our <Link to="/contact" className="text-signal hover:underline">contact page</Link>.
      </p>
    </InfoPage>
  )
}
