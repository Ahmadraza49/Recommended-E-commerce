import { useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'

// Reads a file, resizes it in the browser and returns a compressed data URL.
const fileToDataUrl = (file, mode) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        if (mode === 'logo') {
          const size = 256
          const side = Math.min(img.width, img.height)
          canvas.width = size
          canvas.height = size
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, size, size)
          ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
        } else {
          const scale = Math.min(1, 1600 / img.width)
          canvas.width = Math.round(img.width * scale)
          canvas.height = Math.round(img.height * scale)
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        }
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })

export default function ImageInput({ label, hint, value, onChange, mode = 'banner' }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isLogo = mode === 'logo'

  const pick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file')
      return
    }
    setError('')
    setBusy(true)
    try {
      onChange(await fileToDataUrl(file, mode))
    } catch {
      setError('Could not read that image')
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }

  return (
    <div>
      <label className="text-sm font-medium block mb-1.5">{label}</label>
      {hint && <p className="text-xs text-slate-450 mb-2">{hint}</p>}

      <div className="flex items-start gap-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`relative overflow-hidden border border-dashed border-slate-300 dark:border-white/20 hover:border-signal transition-colors flex items-center justify-center bg-slate-150/30 dark:bg-white/5 ${
            isLogo ? 'h-24 w-24 rounded-2xl shrink-0' : 'w-full aspect-[4/1] min-h-[96px] rounded-2xl'
          }`}
        >
          {value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-xs text-slate-450">
              <ImagePlus size={18} />
              {busy ? 'Processing…' : 'Upload'}
            </span>
          )}
        </button>

        {isLogo && (
          <div className="flex flex-col gap-2 text-sm pt-1">
            <button type="button" onClick={() => inputRef.current?.click()} className="text-signal text-left">
              {value ? 'Change logo' : 'Choose logo'}
            </button>
            {value && (
              <button type="button" onClick={() => onChange('')} className="flex items-center gap-1 text-red-500 text-left">
                <X size={13} /> Remove
              </button>
            )}
          </div>
        )}
      </div>

      {!isLogo && (
        <div className="flex gap-4 mt-2 text-sm">
          <button type="button" onClick={() => inputRef.current?.click()} className="text-signal">
            {value ? 'Change banner' : 'Choose banner'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange('')} className="flex items-center gap-1 text-red-500">
              <X size={13} /> Remove
            </button>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-500 mt-2">{error}</p>}
      <input ref={inputRef} type="file" accept="image/*" onChange={pick} className="hidden" />
    </div>
  )
}