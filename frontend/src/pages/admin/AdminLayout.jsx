import { Outlet } from 'react-router-dom'
import { LayoutGrid, Users, Store, ShoppingCart, Package, Tag, Sparkles, ShieldCheck } from 'lucide-react'
import { SideNav, SideLink } from '../../components/SideNav'

const links = [
  { to: '/admin', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/sellers', label: 'Sellers', icon: Store },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/recommendations', label: 'Recommendations', icon: Sparkles },
]

export default function AdminLayout() {
  return (
    <div className="pt-24 pb-24 mx-auto max-w-7xl px-6 lg:px-10">
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6 lg:gap-10">
        <SideNav>
          <div className="hidden lg:flex items-center gap-3 px-2.5 py-3 mb-2 rounded-xl bg-gradient-to-br from-signal/15 to-purple-500/10">
            <span className="h-9 w-9 rounded-lg bg-signal text-white flex items-center justify-center shrink-0">
              <ShieldCheck size={17} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight">Admin panel</p>
              <p className="text-xs text-slate-550 dark:text-slate-450">Manage Apex</p>
            </div>
          </div>

          {links.map((l) => (
            <SideLink key={l.to} {...l} group="admin" />
          ))}
        </SideNav>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
