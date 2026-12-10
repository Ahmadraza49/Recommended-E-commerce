import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, HelpCircle } from 'lucide-react'

// Replaces the browser's plain confirm() popup with a styled dialog.
//   const confirm = useConfirm()
//   if (!(await confirm({ title: 'Delete coupon?', message: '…', confirmText: 'Delete', danger: true }))) return
const ConfirmContext = createContext(null)

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null)
  const resolver = useRef(null)

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolver.current = resolve
        setDialog(options)
      }),
    []
  )

  const close = (result) => {
    resolver.current?.(result)
    resolver.current = null
    setDialog(null)
  }

  useEffect(() => {
    if (!dialog) return
    const onKey = (e) => e.key === 'Escape' && close(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialog])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AnimatePresence>
        {dialog && (
          <motion.div
            key="confirm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/50 backdrop-blur-sm px-6"
            onClick={() => close(false)}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-slate-150 dark:border-white/10 bg-paper dark:bg-ink-surface p-6 shadow-2xl"
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  dialog.danger ? 'bg-red-500/10 text-red-500' : 'bg-signal/10 text-signal'
                }`}
              >
                {dialog.danger ? <AlertTriangle size={20} /> : <HelpCircle size={20} />}
              </span>
              <h2 className="mt-4 font-display font-semibold text-lg tracking-tightest">{dialog.title || 'Are you sure?'}</h2>
              {dialog.message && (
                <p className="mt-1.5 text-sm text-slate-550 dark:text-slate-450 leading-relaxed">{dialog.message}</p>
              )}
              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => close(false)}
                  className="flex-1 rounded-full border border-slate-150 dark:border-white/15 py-2.5 text-sm font-medium hover:bg-slate-150/40 dark:hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  autoFocus
                  onClick={() => close(true)}
                  className={`flex-1 rounded-full py-2.5 text-sm font-medium text-white transition-colors ${
                    dialog.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-signal hover:opacity-90'
                  }`}
                >
                  {dialog.confirmText || 'Confirm'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ConfirmContext.Provider>
  )
}

export const useConfirm = () => useContext(ConfirmContext)
