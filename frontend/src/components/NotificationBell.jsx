import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Check, Package, Tag, Info, Star, UserPlus } from 'lucide-react'
import api from '../lib/api'
import { useAuthStore } from '../store/authStore'

const ICONS = {
  order_update: Package,
  promotion: Tag,
  system: Info,
  review: Star,
  follow: UserPlus,
}

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function NotificationBell() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const ref = useRef(null)

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const load = () => {
    if (!user) return
    api.get('/notifications').then(({ data }) => setNotifications(data.data)).catch(() => {})
  }

  useEffect(() => {
    load()
    if (!user) return
    const interval = setInterval(load, 30000) // poll every 30s
    return () => clearInterval(interval)
  }, [user])

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const handleOpen = () => {
    setOpen((o) => !o)
  }

  const handleClickNotification = async (n) => {
    if (!n.isRead) {
      await api.put(`/notifications/${n._id}/read`)
      setNotifications((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)))
    }
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  const handleMarkAllRead = async (e) => {
    e.stopPropagation()
    await api.put('/notifications/read-all')
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
  }

  if (!user) return null

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={handleOpen}
        aria-label="Notifications"
        className="relative p-2 rounded-full hover:bg-slate-150/40 dark:hover:bg-white/5 transition-colors focus-ring"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-signal text-white text-[10px] font-medium flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="fixed left-3 right-3 top-[68px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 max-h-[26rem] overflow-y-auto rounded-2xl border border-slate-150 dark:border-white/10 bg-paper dark:bg-ink-surface shadow-xl z-50"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-150 dark:border-white/10 sticky top-0 bg-paper dark:bg-ink-surface">
              <p className="text-sm font-medium">Notifications</p>
              {unreadCount > 0 && (
                <button onClick={handleMarkAllRead} className="flex items-center gap-1 text-xs text-signal hover:underline">
                  <Check size={12} /> Mark all read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="text-sm text-slate-550 dark:text-slate-450 px-4 py-8 text-center">You're all caught up.</p>
            ) : (
              <div className="divide-y divide-slate-150 dark:divide-white/10">
                {notifications.map((n) => {
                  const Icon = ICONS[n.type] || Info
                  return (
                    <button
                      key={n._id}
                      onClick={() => handleClickNotification(n)}
                      className={`w-full text-left px-4 py-3 flex gap-3 hover:bg-slate-150/30 dark:hover:bg-white/5 transition-colors ${
                        !n.isRead ? 'bg-signal/5' : ''
                      }`}
                    >
                      <span className="mt-0.5 shrink-0 h-8 w-8 rounded-full bg-signal/10 text-signal flex items-center justify-center">
                        <Icon size={14} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="text-sm font-medium truncate">{n.title}</span>
                          {!n.isRead && <span className="h-1.5 w-1.5 rounded-full bg-signal shrink-0" />}
                        </span>
                        <span className="block text-xs text-slate-550 dark:text-slate-450 line-clamp-2 mt-0.5">{n.message}</span>
                        <span className="block text-[11px] text-slate-450 mt-1">{timeAgo(n.createdAt)}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
