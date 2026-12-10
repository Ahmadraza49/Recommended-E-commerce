import { useEffect } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { LayoutGrid, Package, ShoppingCart, Sparkles, Store, Settings, ExternalLink, Clock } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { SideNav, SideLink } from '../../components/SideNav'

const links = [
  { to: '/seller', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/seller/products', label: 'Products', icon: Package },
  { to: '/seller/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/seller/store', label: 'Store settings', icon: Settings },
  { to: '/seller/insights', label: 'AI Insights', icon: Sparkles },
]

export default function SellerLayout() {
  const { user, refreshMe } = useAuthStore()
  const { pathname } = useLocation()
  const store = user?.store
  const storeUrl = store?.slug ? `/stores/${store.slug}` : null

  // pick up a fresh verification status whenever the seller opens the dashboard
  useEffect(() => {
    refreshMe()
  }, [])

  // sellers wait for admin approval before they can list products (admins are exempt)
  const pending =
    user?.role === 'seller' && store && typeof store === 'object' && store.isVerified === false
  const addProductBlocked = pending && pathname === '/seller/products/new'

  return (
    <div className="pt-24 pb-24 mx-auto max-w-7xl px-6 lg:px-10">
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6 lg:gap-10">
        <SideNav>
          {store && (
            <Link
              to={storeUrl || '#'}
              title="Open my store"
              className="hidden lg:flex items-center gap-3 px-2.5 py-3 mb-2 rounded-xl bg-gradient-to-br from-signal/15 to-purple-500/10 hover:from-signal/25 hover:to-purple-500/15 transition-colors"
            >
              <span className="h-9 w-9 shrink-0 rounded-lg overflow-hidden bg-slate-150 dark:bg-white/10 flex items-center justify-center">
                {store.logo ? (
                  <img src={store.logo} alt={store.name} className="h-full w-full object-cover" />
                ) : (
                  <Store size={15} className="text-slate-450" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{store.name}</p>
                <p className="text-xs text-slate-450">{pending ? 'Pending review' : 'Your store'}</p>
              </div>
            </Link>
          )}

          {links.map((l) => (
            <SideLink key={l.to} {...l} group="seller" />
          ))}

          {storeUrl && (
            <Link
              to={storeUrl}
              className="group shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 lg:mt-3 rounded-xl text-sm font-medium whitespace-nowrap text-white bg-gradient-to-r from-signal to-purple-500 shadow-[0_10px_24px_-10px_rgba(46,92,255,0.8)] hover:shadow-[0_14px_28px_-10px_rgba(46,92,255,0.9)] hover:-translate-y-0.5 transition-all"
            >
              <ExternalLink size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              View my store
            </Link>
          )}
        </SideNav>

        <div className="min-w-0">
          {pending && (
            <div className="flex items-start gap-3 mb-6 px-4 py-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-sm text-amber-700 dark:text-amber-400">
              <Clock size={16} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Your store is waiting for verification</p>
                <p className="mt-0.5 opacity-90">
                  An admin will review it shortly and we'll email you as soon as it's approved. You can add
                  products after that.
                </p>
              </div>
            </div>
          )}

          {addProductBlocked ? (
            <div className="rounded-2xl border border-slate-150 dark:border-white/10 p-8 text-center">
              <span className="mx-auto h-12 w-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center">
                <Clock size={20} />
              </span>
              <h2 className="font-display font-semibold text-xl mt-4">Almost there</h2>
              <p className="text-sm text-slate-550 dark:text-slate-450 mt-2 max-w-md mx-auto">
                You can add products once an admin verifies your store. In the meantime, finish your store
                profile with a logo, banner and description.
              </p>
              <Link
                to="/seller/store"
                className="inline-block mt-6 px-6 py-3 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium"
              >
                Edit store profile
              </Link>
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </div>
    </div>
  )
}