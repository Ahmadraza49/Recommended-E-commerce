import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, ShoppingBag, Moon, Sun, Menu, X, User, LogOut, LayoutDashboard, Package, LayoutGrid, ChevronDown } from 'lucide-react'
import { useTheme } from '../lib/ThemeContext'
import { useAuthStore } from '../store/authStore'
import { useCartStore } from '../store/cartStore'
import { CATEGORIES } from '../lib/categories'
import useStoreScope from '../lib/useStoreScope'
import Logo from './Logo'
import NotificationBell from './NotificationBell'
import SearchBox from './SearchBox'
import { OfferPill } from './WelcomeOffer'

const links = [
  { label: 'Shop', to: '/products' },
]

export default function Navbar() {
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { items, fetchCart } = useCartStore()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const catRef = useRef(null)

  // On a store page (/stores/:slug) show only that store's categories,
  // everywhere else show all categories.
  const { slug: storeSlug, names: storeCats } = useStoreScope()
  const visibleCategories = storeSlug
    ? CATEGORIES.filter((c) => storeCats?.includes(c.name))
    : CATEGORIES
  const categoryLink = (name) =>
    storeSlug
      ? `/stores/${storeSlug}?category=${encodeURIComponent(name)}`
      : `/products?category=${encodeURIComponent(name)}`

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (user) fetchCart()
  }, [user])

  useEffect(() => {
    const onClickOutside = (e) => {
      if (catRef.current && !catRef.current.contains(e.target)) setCatOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const cartCount = items.reduce((s, i) => s + i.quantity, 0)

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-paper/80 dark:bg-ink/80 backdrop-blur-xl border-b border-slate-150/60 dark:border-white/10'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav className="mx-auto max-w-7xl px-6 lg:px-10 h-16 flex items-center justify-between">
        <Link to="/" className="focus-ring shrink-0">
          <Logo />
        </Link>

        <div className="hidden md:flex items-center gap-9">
          <div className="relative" ref={catRef}>
            <button
              onClick={() => setCatOpen((o) => !o)}
              className="flex items-center gap-1.5 text-sm text-slate-550 dark:text-slate-450 hover:text-ink dark:hover:text-paper transition-colors focus-ring"
            >
              <LayoutGrid size={15} />
              Categories
              <ChevronDown size={13} className={`transition-transform ${catOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {catOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 mt-3 w-[36rem] max-w-[90vw] rounded-2xl border border-slate-150 dark:border-white/10 bg-paper dark:bg-ink-surface shadow-xl p-3 grid grid-cols-2 sm:grid-cols-3 gap-1 z-50"
                >
                  {visibleCategories.map((c) => (
                    <Link
                      key={c.name}
                      to={categoryLink(c.name)}
                      onClick={() => setCatOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-150/40 dark:hover:bg-white/5 transition-colors"
                    >
                      <span className="h-8 w-8 shrink-0 rounded-lg bg-slate-150/60 dark:bg-white/5 flex items-center justify-center">
                        <c.icon size={15} className="text-signal" />
                      </span>
                      <span className="text-sm leading-tight">{c.name}</span>
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {links.map((l) => (
            <Link
              key={l.label}
              to={l.to}
              className="text-sm text-slate-550 dark:text-slate-450 hover:text-ink dark:hover:text-paper transition-colors focus-ring"
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-4">
          <OfferPill />
          <SearchBox />

          {user && (
            <Link to="/wishlist" aria-label="Wishlist" className="text-ink dark:text-paper hover:text-signal transition-colors focus-ring">
              <Heart size={18} strokeWidth={1.75} />
            </Link>
          )}

          {user && <NotificationBell />}

          <Link to="/cart" aria-label="Cart" data-cart-target className="relative text-ink dark:text-paper hover:text-signal transition-colors focus-ring">
            <ShoppingBag size={18} strokeWidth={1.75} />
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 h-4 w-4 rounded-full bg-signal text-white text-[10px] font-mono flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="text-ink dark:text-paper hover:text-signal transition-colors focus-ring"
          >
            {theme === 'dark' ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
          </button>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="h-9 w-9 rounded-full overflow-hidden bg-ink dark:bg-paper text-paper dark:text-ink flex items-center justify-center text-sm font-medium focus-ring"
              >
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                ) : (
                  user.name?.[0]?.toUpperCase() || <User size={15} />
                )}
              </button>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  onMouseLeave={() => setMenuOpen(false)}
                  className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-150 dark:border-white/10 bg-paper dark:bg-ink-surface shadow-xl py-1.5 text-sm"
                >
                  <Link to="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-slate-150/40 dark:hover:bg-white/5">
                    <User size={14} /> Profile
                  </Link>
                  <Link to="/orders" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-slate-150/40 dark:hover:bg-white/5">
                    <Package size={14} /> Orders
                  </Link>
                  {(user.role === 'seller' || user.role === 'admin') && (
                    <Link to={user.role === 'admin' ? '/admin' : '/seller'} onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-slate-150/40 dark:hover:bg-white/5">
                      <LayoutDashboard size={14} /> {user.role === 'admin' ? 'Admin panel' : 'Seller dashboard'}
                    </Link>
                  )}
                  <button
                    onClick={() => { logout(); setMenuOpen(false); navigate('/') }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-slate-150/40 dark:hover:bg-white/5 text-left text-red-500"
                  >
                    <LogOut size={14} /> Log out
                  </button>
                </motion.div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="ml-1 px-4 py-2 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors focus-ring"
            >
              Sign in
            </Link>
          )}
        </div>

        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

          {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="md:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain bg-paper dark:bg-ink border-t border-slate-150 dark:border-white/10 px-6 pt-6 pb-24 space-y-4"
        >
          <OfferPill onNavigate={() => setOpen(false)} />
          {links.map((l) => (
            <Link key={l.label} to={l.to} onClick={() => setOpen(false)} className="block text-base">
              {l.label}
            </Link>
          ))}
          <div>
            <p className="text-xs font-medium text-slate-450 uppercase tracking-wider mb-2.5">Categories</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {visibleCategories.map((c) => (
                <Link
                  key={c.name}
                  to={categoryLink(c.name)}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 text-sm text-slate-550 dark:text-slate-450"
                >
                  <c.icon size={14} className="text-signal shrink-0" /> {c.name}
                </Link>
              ))}
            </div>
          </div>
          <Link to="/cart" onClick={() => setOpen(false)} className="block text-base">Cart ({cartCount})</Link>
          {user ? (
            <>
              <Link to="/wishlist" onClick={() => setOpen(false)} className="block text-base">Wishlist</Link>
              <Link to="/orders" onClick={() => setOpen(false)} className="block text-base">Orders</Link>
              <Link to="/profile" onClick={() => setOpen(false)} className="block text-base">Profile</Link>
              {(user.role === 'seller' || user.role === 'admin') && (
                <Link
                  to={user.role === 'admin' ? '/admin' : '/seller'}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 text-base font-medium text-signal"
                >
                  <LayoutDashboard size={17} /> {user.role === 'admin' ? 'Admin panel' : 'Seller dashboard'}
                </Link>
              )}
              <button onClick={() => { logout(); setOpen(false); navigate('/') }} className="block text-base text-red-500">Log out</button>
            </>
          ) : (
            <Link to="/login" onClick={() => setOpen(false)} className="block text-base text-signal">Sign in</Link>
          )}
          <button onClick={toggleTheme} className="text-sm text-slate-550">
            Switch to {theme === 'dark' ? 'light' : 'dark'} mode
          </button>
        </motion.div>
      )}
    </header>
  )
}