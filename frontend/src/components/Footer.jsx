import { Link } from 'react-router-dom'
import Logo from './Logo'
import { useAuthStore } from '../store/authStore'

const linkCls = 'text-sm text-slate-550 dark:text-slate-450 hover:text-signal transition-colors focus-ring'

export default function Footer() {
  const user = useAuthStore((s) => s.user)
  const isSeller = user?.role === 'seller' || user?.role === 'admin'

  // `to` = real page; links without `to` are not built yet
  const columns = [
    {
      title: 'Shop',
      links: [
        { label: 'New arrivals', to: '/products?sort=-createdAt' },
        { label: 'Best sellers', to: '/products?sort=-numReviews' },
        { label: 'Categories', to: '/products' },
        { label: 'Flash sales', to: '/products?flash=true' },
      ],
    },
    {
      title: 'Sell',
      links: [
        { label: 'Become a seller', to: isSeller ? '/seller/store' : '/sell/start' },
        { label: 'Seller dashboard', to: isSeller ? '/seller' : '/sell/start' },
        { label: 'Add a product', to: isSeller ? '/seller/products/new' : '/sell/start' },
        { label: 'Seller orders', to: isSeller ? '/seller/orders' : '/sell/start' },
      ],
    },
    {
      title: 'Support',
      links: [
        { label: 'Help center', to: '/help' },
        { label: 'Track order', to: '/orders' },
        { label: 'Returns', to: '/returns' },
        { label: 'Contact us', to: '/contact' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About Apex', to: '/about' },
        { label: 'Careers', to: '/careers' },
        { label: 'Privacy policy', to: '/privacy' },
        { label: 'Terms of service', to: '/terms' },
      ],
    },
  ]

  return (
    <footer className="border-t border-slate-150 dark:border-white/10">
      <div className="mx-auto max-w-7xl px-6 lg:px-10 py-16 grid grid-cols-2 md:grid-cols-5 gap-10">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="text-sm text-slate-550 dark:text-slate-450 mt-3 max-w-[20ch]">
            The marketplace that understands what you're looking for.
          </p>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-sm font-medium mb-4">{col.title}</p>
            <ul className="space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.to ? (
                    <Link to={l.to} className={linkCls}>
                      {l.label}
                    </Link>
                  ) : (
                    <span className="text-sm text-slate-450 dark:text-slate-550 cursor-default">{l.label}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-150 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-6 lg:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-550 dark:text-slate-450">
          <p>© {new Date().getFullYear()} Apex. All rights reserved.</p>
          <p>Built by Ahmad Raza · Islamia University of Bahawalpur</p>
        </div>
      </div>
    </footer>
  )
}
