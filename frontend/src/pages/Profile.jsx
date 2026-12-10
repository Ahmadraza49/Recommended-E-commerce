import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Package, Heart, Store, LayoutDashboard, ChevronRight, Mail, CalendarDays, KeyRound, LogOut, ShieldCheck,
  CheckCircle2, AlertCircle, Loader2,
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import api from '../lib/api'
import ImageInput from '../components/ImageInput'

const ROLE = {
  buyer: { label: 'Buyer', cls: 'bg-signal/10 text-signal' },
  seller: { label: 'Seller', cls: 'bg-purple-500/10 text-purple-500' },
  admin: { label: 'Admin', cls: 'bg-amber-500/10 text-amber-600' },
}

const inputCls =
  'w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm'

const PHONE_RE = /^\+?[\d\s-]{7,18}$/

export default function Profile() {
  const { user, logout, updateUser } = useAuthStore()
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', avatar: user?.avatar || '' })
  const [status, setStatus] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)
  const [counts, setCounts] = useState({ orders: null, wishlist: null })
  const [pwOpen, setPwOpen] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwStatus, setPwStatus] = useState({ type: '', text: '' })
  const [pwSaving, setPwSaving] = useState(false)

  // the stored user can be older than the database, so fill the form once the fresh copy arrives
  useEffect(() => {
    setForm({ name: user?.name || '', phone: user?.phone || '', avatar: user?.avatar || '' })
  }, [user?._id, user?.avatar]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    api.get('/orders/mine').then(({ data }) => setCounts((c) => ({ ...c, orders: data.data.length }))).catch(() => {})
    api.get('/wishlist').then(({ data }) => setCounts((c) => ({ ...c, wishlist: (data.data?.products || data.data || []).length }))).catch(() => {})
  }, [])

  const dirty =
    form.name !== (user?.name || '') || form.phone !== (user?.phone || '') || form.avatar !== (user?.avatar || '')

  const handleSave = async (e) => {
    e.preventDefault()
    const name = form.name.trim()
    const phone = form.phone.trim()

    if (name.length < 2) return setStatus({ type: 'error', text: 'Please enter your full name.' })
    if (phone && !PHONE_RE.test(phone)) return setStatus({ type: 'error', text: 'That phone number does not look right.' })

    setSaving(true)
    setStatus({ type: '', text: '' })
    try {
      const { data } = await api.put('/auth/me', { name, phone, avatar: form.avatar })
      updateUser({ name: data.data.name, phone: data.data.phone, avatar: data.data.avatar })
      setStatus({ type: 'success', text: 'Your profile has been updated.' })
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.message || 'Could not save your changes. Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  const handlePassword = async (e) => {
    e.preventDefault()
    if (!pw.current || !pw.next) return setPwStatus({ type: 'error', text: 'Fill in all the fields.' })
    if (pw.next.length < 6) return setPwStatus({ type: 'error', text: 'New password must be at least 6 characters.' })
    if (pw.next !== pw.confirm) return setPwStatus({ type: 'error', text: 'The new passwords do not match.' })

    setPwSaving(true)
    setPwStatus({ type: '', text: '' })
    try {
      await api.put('/auth/change-password', { currentPassword: pw.current, newPassword: pw.next })
      setPw({ current: '', next: '', confirm: '' })
      setPwStatus({ type: 'success', text: 'Password updated. Use it the next time you sign in.' })
    } catch (err) {
      setPwStatus({ type: 'error', text: err.response?.data?.message || 'Could not update your password.' })
    } finally {
      setPwSaving(false)
    }
  }

  const role = ROLE[user?.role] || ROLE.buyer
  const since = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : null

  const links = [
    { to: '/orders', icon: Package, title: 'Orders', text: 'Track & view history', count: counts.orders },
    { to: '/wishlist', icon: Heart, title: 'Wishlist', text: 'Saved items', count: counts.wishlist },
    user?.role === 'admin'
      ? { to: '/admin', icon: ShieldCheck, title: 'Admin panel', text: 'Manage the marketplace' }
      : user?.role === 'seller'
        ? { to: '/seller', icon: LayoutDashboard, title: 'Seller dashboard', text: 'Manage your store' }
        : { to: '/sell/start', icon: Store, title: 'Become a seller', text: 'Open your store' },
  ]

  return (
    <div className="pt-28 pb-24 mx-auto max-w-2xl px-6 lg:px-10">
      {/* header card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-slate-150 dark:border-white/10 p-6 sm:p-8 mb-6"
      >
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-signal/10 blur-3xl" />
        <div className="relative flex items-center gap-5">
          <span className="h-20 w-20 rounded-full overflow-hidden bg-gradient-to-br from-signal to-purple-500 text-white text-3xl font-semibold flex items-center justify-center shrink-0">
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="h-full w-full object-cover" />
            ) : (
              user?.name?.[0]?.toUpperCase() || 'U'
            )}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest truncate">
                {user?.name || 'Your profile'}
              </h1>
              <span className={`text-[11px] font-medium rounded-full px-2.5 py-1 ${role.cls}`}>{role.label}</span>
            </div>
            <p className="flex items-center gap-2 text-sm text-slate-550 dark:text-slate-450 mt-1.5 truncate">
              <Mail size={14} className="shrink-0" /> <span className="truncate">{user?.email}</span>
            </p>
            {since && (
              <p className="flex items-center gap-2 text-xs text-slate-450 mt-1">
                <CalendarDays size={13} /> Member since {since}
              </p>
            )}
          </div>
        </div>
      </motion.div>

      {/* shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
        {links.map((l, i) => (
          <motion.div key={l.to} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * (i + 1) }}>
            <Link
              to={l.to}
              className="group flex h-full items-start gap-3 border border-slate-150 dark:border-white/10 rounded-2xl p-4 hover:border-signal hover:shadow-[0_12px_30px_-16px_rgba(46,92,255,0.4)] transition-all"
            >
              <span className="h-9 w-9 rounded-xl bg-signal/10 text-signal flex items-center justify-center shrink-0">
                <l.icon size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-medium">
                  {l.title}
                  {typeof l.count === 'number' && (
                    <span className="text-[11px] font-mono rounded-full bg-slate-150/60 dark:bg-white/10 px-2 py-0.5">{l.count}</span>
                  )}
                </span>
                <span className="block text-xs text-slate-550 dark:text-slate-450 mt-0.5">{l.text}</span>
              </span>
              <ChevronRight size={15} className="text-slate-450 mt-1 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        ))}
      </div>

      {/* edit form */}
      <h2 className="font-display font-semibold text-xl tracking-tightest mb-5">Personal details</h2>
      <form onSubmit={handleSave} className="space-y-5">
        <ImageInput
          label="Profile photo"
          hint="Shown in the top bar and on your reviews."
          mode="logo"
          value={form.avatar}
          onChange={(avatar) => setForm({ ...form, avatar })}
        />

        <div>
          <label className="text-sm font-medium block mb-1.5">Full name</label>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            maxLength={60}
            className={inputCls}
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-1.5">Email</label>
          <input value={user?.email || ''} disabled className={`${inputCls} opacity-60 cursor-not-allowed`} />
          <p className="text-xs text-slate-450 mt-1.5">Your email is your sign-in and cannot be changed here.</p>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1.5">Phone</label>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="0300 1234567"
            inputMode="tel"
            className={inputCls}
          />
        </div>

        {status.text && (
          <p
            role="status"
            className={`flex items-center gap-2 text-sm rounded-xl px-4 py-3 ${
              status.type === 'success' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-500'
            }`}
          >
            {status.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {status.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || !dirty}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving && <Loader2 size={15} className="animate-spin" />}
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>

      {/* security + session */}
      <div className="mt-12 rounded-2xl border border-slate-150 dark:border-white/10 divide-y divide-slate-150 dark:divide-white/10">
        <div>
          <button
            type="button"
            onClick={() => { setPwOpen((o) => !o); setPwStatus({ type: '', text: '' }) }}
            className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-150/30 dark:hover:bg-white/5 transition-colors rounded-t-2xl"
          >
            <KeyRound size={17} className="text-signal" />
            <span className="flex-1">
              <span className="block text-sm font-medium">Change password</span>
              <span className="block text-xs text-slate-550 dark:text-slate-450">Enter your current password and pick a new one.</span>
            </span>
            <ChevronRight size={15} className={`text-slate-450 transition-transform ${pwOpen ? 'rotate-90' : ''}`} />
          </button>

          {pwOpen && (
            <form onSubmit={handlePassword} className="px-4 pb-5 space-y-3">
              <input
                type="password"
                autoComplete="current-password"
                placeholder="Current password"
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
                className={inputCls}
              />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="New password (min 6 characters)"
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
                className={inputCls}
              />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Confirm new password"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                className={inputCls}
              />
              {pwStatus.text && (
                <p
                  role="status"
                  className={`flex items-center gap-2 text-sm rounded-xl px-4 py-3 ${
                    pwStatus.type === 'success' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-500'
                  }`}
                >
                  {pwStatus.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  {pwStatus.text}
                </p>
              )}
              <div className="flex items-center gap-4 flex-wrap">
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink text-sm font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
                >
                  {pwSaving && <Loader2 size={15} className="animate-spin" />}
                  {pwSaving ? 'Updating…' : 'Update password'}
                </button>
                <Link to="/forgot-password" className="text-xs text-signal hover:underline">Forgot current password?</Link>
              </div>
            </form>
          )}
        </div>
        <button onClick={logout} className="w-full flex items-center gap-3 p-4 text-left hover:bg-red-500/5 transition-colors rounded-b-2xl">
          <LogOut size={17} className="text-red-500" />
          <span className="text-sm font-medium text-red-500">Log out</span>
        </button>
      </div>
    </div>
  )
}
