import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import api from '../../lib/api'
import { useConfirm } from '../../components/ConfirmDialog'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const confirm = useConfirm()

  useEffect(() => {
    api
      .get('/admin/users')
      .then(({ data }) => setUsers(Array.isArray(data.data) ? data.data : []))
      .catch((err) => setError(err.response?.data?.message || err.message || 'Could not load users'))
      .finally(() => setLoading(false))
  }, [])

  const handleDelete = async (u) => {
    const ok = await confirm({
      title: 'Remove this user?',
      message: `${u.name} (${u.email}) will lose access to their account.`,
      confirmText: 'Remove',
      danger: true,
    })
    if (!ok) return
    setActionError('')
    try {
      await api.delete(`/admin/users/${u._id}`)
      setUsers((prev) => prev.filter((x) => x._id !== u._id))
    } catch (err) {
      setActionError(err.response?.data?.message || 'Action failed')
    }
  }

  return (
    <div>
      <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-tightest mb-8">Users</h1>

      {loading && <p className="text-slate-550 dark:text-slate-450">Loading…</p>}
      {error && (
        <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
      )}

      {actionError && (
        <p className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 mb-4">{actionError}</p>
      )}

      {!loading && !error && (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u._id} className="flex items-center gap-4 border border-slate-150 dark:border-white/10 rounded-xl p-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{u.name}</p>
                <p className="text-xs text-slate-550 dark:text-slate-450 truncate">{u.email}</p>
              </div>
              <span className="text-xs font-mono capitalize px-2.5 py-1 rounded-full bg-slate-150/50 dark:bg-white/5">{u.role}</span>
              {u.role !== 'admin' && (
                <button onClick={() => handleDelete(u)} aria-label="Remove user" className="text-slate-450 hover:text-red-500 p-1.5">
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}