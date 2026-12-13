import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, X, Send, Sparkles } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'

const WELCOME = "Hi! I'm Apex's AI assistant. Ask me about products, orders, shipping, or returns."

// The AI replies with light markdown: show **bold** as bold and "* " lists as bullets.
const formatReply = (text) =>
  text
    .replace(/^\s*[*-]\s+/gm, '• ')
    .split(/\*\*(.+?)\*\*/g)
    .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([{ role: 'model', text: WELCOME }])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, open])

  const send = async (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || sending) return

    const history = messages.filter((m) => m.role !== 'error')
    setMessages((prev) => [...prev, { role: 'user', text }])
    setInput('')
    setSending(true)

    try {
      const { data } = await api.post('/ai/chat', { message: text, history })
      setMessages((prev) => [...prev, { role: 'model', text: data.data }])
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'error', text: getErrorMessage(err) }])
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Open AI chat"
        className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full bg-ink dark:bg-signal text-paper flex items-center justify-center shadow-[0_10px_30px_-8px_rgba(11,11,13,0.4)] hover:scale-105 transition-transform focus-ring"
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="fixed bottom-24 right-6 z-50 w-[calc(100vw-3rem)] max-w-sm h-[28rem] rounded-2xl border border-slate-150 dark:border-white/10 bg-paper dark:bg-ink-surface shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center gap-2 px-4 py-3.5 border-b border-slate-150 dark:border-white/10">
              <Sparkles size={15} className="text-signal" />
              <span className="text-sm font-medium">Apex AI Assistant</span>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-ink dark:bg-signal text-paper rounded-br-sm'
                        : m.role === 'error'
                        ? 'bg-red-500/10 text-red-500 rounded-bl-sm'
                        : 'bg-slate-150/50 dark:bg-white/5 rounded-bl-sm'
                    }`}
                  >
                    {m.role === 'model' ? formatReply(m.text) : m.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="bg-slate-150/50 dark:bg-white/5 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-sm text-slate-550 dark:text-slate-450">
                    Typing…
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={send} className="flex items-center gap-2 p-3 border-t border-slate-150 dark:border-white/10">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about products, orders…"
                className="flex-1 px-3.5 py-2.5 rounded-full border border-slate-150 dark:border-white/15 bg-transparent text-sm focus-ring outline-none"
              />
              <button
                type="submit"
                disabled={sending}
                aria-label="Send"
                className="h-9 w-9 shrink-0 rounded-full bg-ink dark:bg-signal text-paper flex items-center justify-center disabled:opacity-50 focus-ring"
              >
                <Send size={14} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
