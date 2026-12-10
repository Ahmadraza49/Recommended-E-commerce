import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight, ChevronLeft } from 'lucide-react'

// Shared sidebar for the admin and seller dashboards.
// Desktop: a sticky card with a stacked list.
// Mobile: a horizontal row that scrolls. So users can tell there is more, it fades out at an edge
// that has hidden items, shows a small arrow there, and the active item is scrolled into view.
export function SideNav({ children }) {
  const ref = useRef(null)
  const [more, setMore] = useState({ left: false, right: false })

  const measure = () => {
    const el = ref.current
    if (!el) return
    setMore({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    })
  }

  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const scrollBy = (dir) => ref.current?.scrollBy({ left: dir * 160, behavior: 'smooth' })

  // fade only the edges that hide something (mobile only — desktop sets the mask to none)
  const fade = `linear-gradient(to right, ${more.left ? 'transparent 0, #000 36px' : '#000 0'}, ${
    more.right ? '#000 calc(100% - 36px), transparent 100%' : '#000 100%'
  })`

  return (
    <div className="relative lg:sticky lg:top-24 lg:self-start">
      <aside
        ref={ref}
        onScroll={measure}
        style={{ '--fade': fade }}
        className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-3 lg:overflow-visible
          [mask-image:var(--fade)] lg:[mask-image:none]
          lg:rounded-2xl lg:border lg:border-slate-150 lg:dark:border-white/10 lg:p-3 lg:bg-white/50 lg:dark:bg-white/[0.02]
          [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </aside>

      {/* mobile-only arrows, shown only on the side that still has items */}
      {more.right && (
        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label="Show more menu items"
          className="lg:hidden absolute right-0 top-[7px] h-8 w-8 rounded-full bg-ink text-paper dark:bg-paper dark:text-ink shadow-lg flex items-center justify-center"
        >
          <ChevronRight size={16} />
        </button>
      )}
      {more.left && (
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label="Show previous menu items"
          className="lg:hidden absolute left-0 top-[7px] h-8 w-8 rounded-full bg-ink text-paper dark:bg-paper dark:text-ink shadow-lg flex items-center justify-center"
        >
          <ChevronLeft size={16} />
        </button>
      )}
    </div>
  )
}

function LinkBody({ isActive, icon: Icon, label, group }) {
  const ref = useRef(null)

  // on a phone, bring the current page's button into view when the page opens
  useEffect(() => {
    if (!isActive || !window.matchMedia('(max-width: 1023px)').matches) return
    ref.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [isActive])

  return (
    <span
      ref={ref}
      className={`relative flex items-center gap-3 px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
        isActive ? 'text-signal' : 'text-slate-550 dark:text-slate-450 hover:text-ink dark:hover:text-paper'
      }`}
    >
      {isActive && (
        <motion.span
          layoutId={`side-active-${group}`}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          className="absolute inset-0 rounded-xl bg-signal/10 ring-1 ring-signal/25"
        />
      )}
      <span
        className={`relative h-8 w-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
          isActive
            ? 'bg-signal text-white shadow-[0_8px_18px_-8px_rgba(46,92,255,0.9)]'
            : 'bg-slate-150/60 dark:bg-white/5 group-hover:bg-slate-150 dark:group-hover:bg-white/10 group-hover:scale-105'
        }`}
      >
        <Icon size={16} strokeWidth={isActive ? 2 : 1.75} />
      </span>
      <span className="relative">{label}</span>
    </span>
  )
}

// `group` keeps the sliding highlight separate when two sidebars exist in one app
export function SideLink({ to, end, icon, label, group = 'nav' }) {
  return (
    <NavLink to={to} end={end} className="group relative shrink-0 rounded-xl focus-ring">
      {({ isActive }) => <LinkBody isActive={isActive} icon={icon} label={label} group={group} />}
    </NavLink>
  )
}
