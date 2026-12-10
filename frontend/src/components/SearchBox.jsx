import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Sparkles, Loader2, LayoutGrid } from 'lucide-react'
import api from '../lib/api'
import { formatPrice } from '../lib/format'
import { CATEGORIES } from '../lib/categories'

const EMPTY = { products: [], stores: [], categories: [] }
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// bolds the part of the text that matches what the user typed
function Highlight({ text, query }) {
  if (!query) return text
  const parts = text.split(new RegExp(`(${escapeRegex(query)})`, 'i'))
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <mark key={i} className="bg-transparent text-signal font-semibold">{part}</mark>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function Heading({ children }) {
  return (
    <p className="px-3 pt-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-450">{children}</p>
  )
}

function Row({ active, onClick, onHover, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onHover}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
        active ? 'bg-slate-150/60 dark:bg-white/10' : ''
      }`}
    >
      {children}
    </button>
  )
}

export default function SearchBox() {
  const navigate = useNavigate()
  const wrapRef = useRef(null)
  const reqId = useRef(0)

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(EMPTY)
  const [active, setActive] = useState(-1)

  const q = query.trim()
  const showPanel = open && q.length >= 2

  // close when clicking outside
  useEffect(() => {
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  // debounced fetch (250ms after the last keystroke); stale answers are ignored
  useEffect(() => {
    if (q.length < 2) {
      setData(EMPTY)
      setLoading(false)
      return
    }
    setLoading(true)
    const id = ++reqId.current
    const t = setTimeout(async () => {
      try {
        const { data: res } = await api.get('/search/suggest', { params: { q } })
        if (id === reqId.current) setData(res.data)
      } catch {
        if (id === reqId.current) setData(EMPTY)
      } finally {
        if (id === reqId.current) setLoading(false)
      }
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  const go = (path) => {
    navigate(path)
    setOpen(false)
    setQuery('')
    setActive(-1)
  }

  // one flat list so the arrow keys can walk through every row
  const items = [
    ...data.stores.map((s) => ({ key: `s-${s._id}`, run: () => go(`/stores/${s.slug}`) })),
    ...data.products.map((p) => ({ key: `p-${p._id}`, run: () => go(`/products/${p.slug}`) })),
    ...data.categories.map((c) => ({ key: `c-${c}`, run: () => go(`/products?category=${encodeURIComponent(c)}`) })),
    { key: 'ai', run: () => go(`/search?q=${encodeURIComponent(q)}`) },
  ]
  const storeStart = 0
  const productStart = data.stores.length
  const categoryStart = productStart + data.products.length
  const aiIndex = items.length - 1
  const hasMatches = data.stores.length + data.products.length + data.categories.length > 0

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (i + 1) % items.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1))
    } else if (e.key === 'Escape') {
      setOpen(false)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (!q) return
      if (showPanel && active >= 0 && items[active]) items[active].run()
      else go(`/products?keyword=${encodeURIComponent(q)}`)
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-450 pointer-events-none" />
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search products, stores…"
        autoComplete="off"
        className="w-40 lg:w-56 pl-8 pr-8 py-2 rounded-full border border-slate-150 dark:border-white/15 bg-transparent text-sm focus-ring outline-none"
      />
      {loading && (
        <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-450" />
      )}

      {showPanel && (
        <div className="absolute right-0 mt-2 w-[26rem] max-w-[90vw] rounded-2xl border border-slate-150 dark:border-white/10 bg-paper dark:bg-ink-surface shadow-xl p-2 z-50">
          {data.stores.length > 0 && (
            <>
              <Heading>Stores</Heading>
              {data.stores.map((s, i) => (
                <Row
                  key={s._id}
                  active={active === storeStart + i}
                  onHover={() => setActive(storeStart + i)}
                  onClick={items[storeStart + i].run}
                >
                  <span className="h-9 w-9 shrink-0 rounded-lg overflow-hidden bg-signal/10 text-signal flex items-center justify-center text-sm font-semibold">
                    {s.logo ? <img src={s.logo} alt="" className="h-full w-full object-cover" /> : s.name[0]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm truncate"><Highlight text={s.name} query={q} /></span>
                    <span className="block text-xs text-slate-450">Store</span>
                  </span>
                </Row>
              ))}
            </>
          )}

          {data.products.length > 0 && (
            <>
              <Heading>
                {data.tier === 4 ? 'No exact match — popular right now' : data.tier > 1 ? 'Similar products' : 'Products'}
              </Heading>
              {data.products.map((p, i) => (
                <Row
                  key={p._id}
                  active={active === productStart + i}
                  onHover={() => setActive(productStart + i)}
                  onClick={items[productStart + i].run}
                >
                  <span className="h-9 w-9 shrink-0 rounded-lg overflow-hidden bg-slate-150/50 dark:bg-white/5">
                    {p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm truncate"><Highlight text={p.name} query={q} /></span>
                    <span className="block text-xs text-slate-450 truncate">{p.category}</span>
                  </span>
                  <span className="font-mono text-xs shrink-0">{formatPrice(p.price)}</span>
                </Row>
              ))}
            </>
          )}

          {data.categories.length > 0 && (
            <>
              <Heading>Categories</Heading>
              {data.categories.map((c, i) => {
                const Icon = CATEGORIES.find((x) => x.name === c)?.icon || LayoutGrid
                return (
                  <Row
                    key={c}
                    active={active === categoryStart + i}
                    onHover={() => setActive(categoryStart + i)}
                    onClick={items[categoryStart + i].run}
                  >
                    <span className="h-9 w-9 shrink-0 rounded-lg bg-slate-150/60 dark:bg-white/5 flex items-center justify-center">
                      <Icon size={15} className="text-signal" />
                    </span>
                    <span className="text-sm"><Highlight text={c} query={q} /></span>
                  </Row>
                )
              })}
            </>
          )}

          {!loading && !hasMatches && (
            <p className="px-3 py-3 text-sm text-slate-450">No direct matches for “{q}”.</p>
          )}

          <div className="mt-1 pt-1 border-t border-slate-150 dark:border-white/10">
            <Row active={active === aiIndex} onHover={() => setActive(aiIndex)} onClick={items[aiIndex].run}>
              <span className="h-9 w-9 shrink-0 rounded-lg bg-signal/10 flex items-center justify-center">
                <Sparkles size={15} className="text-signal" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm truncate">Ask Apex AI: “{q}”</span>
                <span className="block text-xs text-slate-450">Understands sentences like “gaming laptop under 200000”</span>
              </span>
            </Row>
          </div>
        </div>
      )}
    </div>
  )
}