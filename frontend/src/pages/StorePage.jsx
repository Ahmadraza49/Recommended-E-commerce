import { useEffect, useState } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import { Star, Users, ShieldCheck, Package, CalendarDays, Search, Settings } from 'lucide-react'
import api from '../lib/api'
import { formatPrice } from '../lib/format'
import { useAuthStore } from '../store/authStore'

export default function StorePage() {
  const { slug } = useParams()
  const { user } = useAuthStore()
  const [store, setStore] = useState(null)
  const [products, setProducts] = useState([])
  const [following, setFollowing] = useState(false)
  const [followerCount, setFollowerCount] = useState(0)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('default')

  const [searchParams, setSearchParams] = useSearchParams()
  const activeCat = searchParams.get('category') || 'All'
  const setActiveCat = (c) => (c === 'All' ? setSearchParams({}) : setSearchParams({ category: c }))

  useEffect(() => {
    api.get(`/stores/${slug}`).then(({ data }) => {
      setStore(data.data.store)
      setProducts(data.data.products)
      setFollowerCount(data.data.store.followers?.length || 0)
      setFollowing(data.data.store.followers?.includes(user?._id))
    })
  }, [slug])

  const toggleFollow = async () => {
    if (!user) return
    const { data } = await api.post(`/stores/${store._id}/follow`)
    setFollowing(data.following)
    setFollowerCount(data.followerCount)
  }

  if (!store) return <div className="pt-32 text-center text-slate-550">Loading…</div>

  const isOwner = user && (user.store?._id || user.store) === store._id
  const categories = [...new Set(products.map((p) => p.category))]
  const price = (p) => p.discountPrice || p.price

  let shown = products.filter(
    (p) =>
      (activeCat === 'All' || p.category === activeCat) &&
      p.name.toLowerCase().includes(query.trim().toLowerCase())
  )
  if (sort === 'price-asc') shown = [...shown].sort((a, b) => price(a) - price(b))
  if (sort === 'price-desc') shown = [...shown].sort((a, b) => price(b) - price(a))

  const stats = [
    { icon: Package, label: `${products.length} products` },
    { icon: Users, label: `${followerCount} followers` },
    { icon: Star, label: store.numReviews > 0 ? `${store.rating.toFixed(1)} rating` : 'New store', fill: true },
    { icon: CalendarDays, label: `Since ${new Date(store.createdAt).getFullYear()}` },
  ]

  return (
    <div className="pt-24 pb-24 mx-auto max-w-7xl px-6 lg:px-10">
      {/* Banner */}
      <div className="h-44 sm:h-64 rounded-3xl relative overflow-hidden bg-gradient-to-br from-signal via-indigo-600 to-slate-900">
        {store.banner ? (
          <img src={store.banner} alt="" className="h-full w-full object-cover" />
        ) : (
          <>
            <div className="absolute -top-24 -right-16 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-28 left-1/4 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute top-8 left-8 h-20 w-20 rounded-full border border-white/20" />
          </>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 px-2 sm:px-6 -mt-12 relative">
        <div className="flex items-end gap-4">
          <div className="h-24 w-24 rounded-2xl bg-paper dark:bg-ink border-4 border-paper dark:border-ink overflow-hidden shrink-0 shadow-lg">
            {store.logo ? (
              <img src={store.logo} alt={store.name} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-signal/10 flex items-center justify-center font-display font-semibold text-signal text-3xl">
                {store.name[0]}
              </div>
            )}
          </div>
          <div className="pb-1">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest">{store.name}</h1>
              {store.isVerified && <ShieldCheck size={18} className="text-signal" />}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isOwner && (
            <Link
              to="/seller/store"
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border border-slate-150 dark:border-white/15 hover:bg-slate-150/40 dark:hover:bg-white/5 transition-colors"
            >
              <Settings size={14} /> Edit store
            </Link>
          )}
          {user && !isOwner && (
            <button
              onClick={toggleFollow}
              className={`px-6 py-2.5 rounded-full text-sm font-medium transition-colors ${
                following
                  ? 'border border-slate-150 dark:border-white/15'
                  : 'bg-ink dark:bg-paper text-paper dark:text-ink hover:bg-signal dark:hover:bg-signal dark:hover:text-paper'
              }`}
            >
              {following ? 'Following' : 'Follow'}
            </button>
          )}
        </div>
      </div>

      {/* About + stats */}
      <div className="px-2 sm:px-6">
        {store.description && (
          <p className="text-slate-550 dark:text-slate-450 mt-5 max-w-2xl">{store.description}</p>
        )}
        <div className="flex flex-wrap gap-2.5 mt-5">
          {stats.map((s) => (
            <span
              key={s.label}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-150 dark:border-white/10 text-sm text-slate-550 dark:text-slate-450"
            >
              <s.icon size={14} className={s.fill ? 'fill-signal text-signal' : 'text-signal'} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display font-semibold text-2xl tracking-tightest">
          {activeCat === 'All' ? 'All products' : activeCat}
          <span className="text-slate-450 font-normal text-base ml-2">{shown.length}</span>
        </h2>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-450" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search in store…"
              className="w-44 sm:w-56 pl-8 pr-3 py-2 rounded-full border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 rounded-full border border-slate-150 dark:border-white/15 bg-transparent text-sm outline-none focus-ring"
          >
            <option value="default">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
      </div>

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2 mt-5">
          {['All', ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setActiveCat(c)}
              className={`px-4 py-1.5 rounded-full text-sm transition-colors ${
                activeCat === c
                  ? 'bg-ink text-paper dark:bg-paper dark:text-ink'
                  : 'border border-slate-150 dark:border-white/15 hover:bg-slate-150/40 dark:hover:bg-white/5'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {/* Products */}
      {shown.length === 0 ? (
        <p className="text-slate-450 mt-10">No products found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
          {shown.map((p) => {
            const off = p.discountPrice && p.price > p.discountPrice
              ? Math.round(((p.price - p.discountPrice) / p.price) * 100)
              : 0
            return (
              <Link
                key={p._id}
                to={`/products/${p.slug}`}
                className="group rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10 hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <div className="aspect-square overflow-hidden bg-slate-150/40 dark:bg-white/5 relative">
                  {p.images?.[0] && (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  {off > 0 && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-signal text-white text-xs font-medium">
                      -{off}%
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="font-mono text-sm mt-1.5">
                    {formatPrice(price(p))}
                    {off > 0 && (
                      <span className="text-slate-450 line-through ml-2 text-xs">{formatPrice(p.price)}</span>
                    )}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}