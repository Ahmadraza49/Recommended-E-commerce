import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sparkles, Loader2, AlertTriangle } from 'lucide-react'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import ImageInput from '../../components/ImageInput'

const inputCls =
  'w-full px-4 py-3 rounded-xl border border-slate-150 dark:border-white/15 bg-transparent focus-ring outline-none text-sm'

export default function SellerOnboarding() {
  const navigate = useNavigate()
  const { refreshMe } = useAuthStore()
  const [form, setForm] = useState({ name: '', description: '', logo: '', banner: '' })
  const [sells, setSells] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // AI name suggestions
  const [names, setNames] = useState([])
  const [taken, setTaken] = useState(false)
  const [nameLoading, setNameLoading] = useState(false)
  const nameReq = useRef(0)
  const cache = useRef({})
  const skipRef = useRef('') // a name the user just picked from the chips — don't re-suggest for it

  // AI description
  const [descLoading, setDescLoading] = useState(false)

  // suggest names 1s after the user stops typing (needs 3+ letters)
  useEffect(() => {
    const id = ++nameReq.current // invalidates any answer still on its way
    const n = form.name.trim()

    if (n.length < 3 || skipRef.current === n) {
      setNames([])
      setTaken(false)
      setNameLoading(false)
      return
    }

    const key = `${n.toLowerCase()}|${sells.trim().toLowerCase()}`
    if (cache.current[key]) {
      setNames(cache.current[key].names)
      setTaken(cache.current[key].taken)
      setNameLoading(false)
      return
    }

    setNameLoading(true)
    const t = setTimeout(async () => {
      try {
        const { data } = await api.post('/ai/store-names', { name: n, sells })
        cache.current[key] = data.data
        if (id === nameReq.current) {
          setNames(data.data.names)
          setTaken(data.data.taken)
        }
      } catch {
        if (id === nameReq.current) setNames([])
      } finally {
        if (id === nameReq.current) setNameLoading(false)
      }
    }, 1000)

    return () => clearTimeout(t)
  }, [form.name, sells])

  const pickName = (n) => {
    skipRef.current = n
    setForm((f) => ({ ...f, name: n }))
    setNames([])
    setTaken(false)
  }

  const writeDescription = async () => {
    if (form.name.trim().length < 2) {
      setError('Enter your store name first, then the AI can write the description')
      return
    }
    setError('')
    setDescLoading(true)
    try {
      const { data } = await api.post('/ai/store-description', { name: form.name.trim(), sells })
      setForm((f) => ({ ...f, description: data.data.description }))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not write a description')
    } finally {
      setDescLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await api.post('/stores', form)
      await refreshMe()
      navigate('/seller')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create store')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="pt-28 pb-24 mx-auto max-w-lg px-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display font-semibold text-3xl tracking-tightest">Open your store</h1>
        <p className="text-sm text-slate-550 dark:text-slate-450 mt-2">
          Set up your seller profile — an admin verifies it, then you can add products.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {error && (
            <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Store name + AI ideas */}
          <div>
            <label className="text-sm font-medium block mb-1.5">Store name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputCls}
              placeholder="e.g. Ahmad's Electronics"
              autoComplete="off"
            />

            {taken && (
              <p className="flex items-center gap-1.5 text-xs text-amber-600 mt-2">
                <AlertTriangle size={13} /> A store with this name already exists — try something more unique.
              </p>
            )}

            {nameLoading && (
              <p className="flex items-center gap-1.5 text-xs text-slate-450 mt-2">
                <Loader2 size={13} className="animate-spin" /> AI is thinking of names…
              </p>
            )}

            {!nameLoading && names.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
                <p className="flex items-center gap-1.5 text-xs text-signal mb-2">
                  <Sparkles size={13} /> Name ideas — tap one to use it
                </p>
                <div className="flex flex-wrap gap-2">
                  {names.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => pickName(n)}
                      className="px-3.5 py-1.5 rounded-full text-sm border border-signal/30 text-signal hover:bg-signal/10 transition-colors"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* What will you sell */}
          <div>
            <label className="text-sm font-medium block mb-1.5">
              What will you sell? <span className="text-slate-450 font-normal">(optional — helps the AI)</span>
            </label>
            <input
              value={sells}
              onChange={(e) => setSells(e.target.value)}
              className={inputCls}
              placeholder="e.g. watches, mobile accessories"
            />
          </div>

          {/* Description + AI writer */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium">Description</label>
              <button
                type="button"
                onClick={writeDescription}
                disabled={descLoading}
                className="flex items-center gap-1.5 text-xs text-signal hover:underline disabled:opacity-60"
              >
                {descLoading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                {descLoading ? 'Writing…' : form.description ? 'Rewrite with AI' : 'Write with AI'}
              </button>
            </div>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={`${inputCls} resize-none`}
              placeholder="What does your store sell?"
            />
          </div>

          <ImageInput
            label="Logo (optional)"
            mode="logo"
            hint="Square image works best. You can change it later in Store settings."
            value={form.logo}
            onChange={(v) => setForm({ ...form, logo: v })}
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-ink dark:bg-paper text-paper dark:text-ink font-medium hover:bg-signal dark:hover:bg-signal dark:hover:text-paper transition-colors disabled:opacity-60"
          >
            {submitting ? 'Creating…' : 'Create store'}
          </button>
        </form>
      </motion.div>
    </div>
  )
}