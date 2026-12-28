'use client'

import { useEffect, useState } from 'react'

const STORAGE_KEY = 'laverdi_create_media_tip_dismissed'
export const CREATE_MEDIA_TIP_EVENT = 'laverdi:create-media-tip-dismissed'

export default function CreateMediaTip() {
  const [dismissed, setDismissed] = useState(true) // hidden until we check localStorage (avoids SSR flash)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      setDismissed(localStorage.getItem(STORAGE_KEY) === '1')
    } catch {
      setDismissed(false)
    }
  }, [])

  const dismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {}
    // Let the CreditBalanceChip's pointer hide itself immediately too, without needing a reload.
    window.dispatchEvent(new CustomEvent(CREATE_MEDIA_TIP_EVENT))
  }

  if (!mounted || dismissed) return null

  return (
    <div className="flex items-start gap-2 border-b border-zinc-800 bg-violet-500/10 px-4 py-2.5">
      <span className="text-base leading-none mt-0.5">🎬</span>
      <p className="flex-1 text-xs leading-snug text-violet-200">
        Just ask — this agent can create <span className="font-semibold">videos and images</span> for
        you right in the chat. Each one uses credits; check your balance in the{' '}
        <span className="font-semibold">sidebar ←</span>
      </p>
      <button
        onClick={dismiss}
        aria-label="Dismiss"
        className="shrink-0 text-violet-300/60 hover:text-violet-200 text-xs leading-none mt-0.5"
      >
        ✕
      </button>
    </div>
  )
}
