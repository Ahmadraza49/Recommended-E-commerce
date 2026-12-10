import { useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

// Loads Google's Identity Services script once and renders their official
// button into a container div (Google controls that div's contents — we
// can't build the button ourselves and stay compliant with their branding
// guidelines). Needs VITE_GOOGLE_CLIENT_ID in the frontend .env — see
// https://console.cloud.google.com/apis/credentials for creating one.
export default function GoogleSignInButton({ onError }) {
  const containerRef = useRef(null)
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle)
  const navigate = useNavigate()
  const location = useLocation()
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  useEffect(() => {
    if (!clientId) return

    const el = containerRef.current
    let lastWidth = 0
    let observer

    const handleCredential = async (response) => {
      const res = await loginWithGoogle(response.credential)
      if (res.success) navigate(location.state?.from || '/')
      else onError?.(res.message)
    }

    // Google draws the button at a fixed pixel width, so draw it at the width we have
    // (Google accepts 200–400) and redraw when the space changes (phone rotation, devtools, resize).
    const draw = () => {
      if (!window.google || !el) return
      const width = Math.min(400, Math.max(200, Math.floor(el.clientWidth) || 320))
      if (Math.abs(width - lastWidth) < 2) return
      lastWidth = width
      window.google.accounts.id.renderButton(el, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        width,
        logo_alignment: 'center',
      })
    }

    const init = () => {
      if (!window.google || !el) return
      window.google.accounts.id.initialize({ client_id: clientId, callback: handleCredential })
      draw()
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(draw)
        observer.observe(el)
      }
    }

    if (window.google?.accounts?.id) {
      init()
    } else {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = init
      document.head.appendChild(script)
    }

    return () => observer?.disconnect()
  }, [clientId])

  if (!clientId) {
    // Not configured yet — fail quietly in the UI rather than showing a
    // broken/non-functional button. See README for setup instructions.
    return null
  }

  // min-w-0 + overflow-hidden: the button is a fixed-width iframe, it must never stretch the page
  return <div ref={containerRef} className="flex justify-center w-full min-w-0 overflow-hidden" />
}
