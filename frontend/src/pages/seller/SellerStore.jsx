import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import ImageInput from '../../components/ImageInput'

const inputCls =
  'w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm'

export default function SellerStore() {
  const { refreshMe } = useAuthStore()
  const [form, setForm] = useState(null)
  const [slug, setSlug] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api.get('/stores/mine').then(({ data }) => {
      const s = data.data
      setSlug(s.slug)
      setForm({
        name: s.name || '',
        description: s.description || '',
        logo: s.logo || '',
        banner: s.banner || '',
      })
    })
  }, [])

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg('')
    try {
      await api.put('/stores/mine', form)
      await refreshMe()
      setMsg('Saved')
    } catch (err) {
      setMsg(err.response?.data?.message || 'Could not save')
    } finally {
      setSaving(false)
    }
  }

  if (!form) return <p className="text-slate-550">Loading…</p>

  return (
    <div className="max-w-2xl">
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-display font-semibold text-3xl tracking-tightest">Store settings</h1>
        {slug && (
          <Link to={`/stores/${slug}`} className="text-sm text-signal">
            View my store →
          </Link>
        )}
      </div>

      <form onSubmit={save} className="mt-8 space-y-6">
        <ImageInput
          label="Banner"
          hint="Wide image shown at the top of your store (best around 1600×400)."
          value={form.banner}
          onChange={(v) => setForm({ ...form, banner: v })}
        />

        <ImageInput
          label="Logo"
          mode="logo"
          hint="Square image works best."
          value={form.logo}
          onChange={(v) => setForm({ ...form, logo: v })}
        />

        <div>
          <label className="text-sm font-medium block mb-1.5">Store name</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-1.5">Description</label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={`${inputCls} resize-none`}
            placeholder="What does your store sell?"
          />
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          {msg && <span className={`text-sm ${msg === 'Saved' ? 'text-green-600' : 'text-red-500'}`}>{msg}</span>}
        </div>
      </form>
    </div>
  )
}