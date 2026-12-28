'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { CREATE_MEDIA_TIP_EVENT } from './webchat/CreateMediaTip'

const STORAGE_KEY = 'laverdi_create_media_tip_dismissed'

export default function CreditBalanceChip() {
  const [balance, setBalance] = useState<number | null>(null)
  const [showPointer, setShowPointer] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/credits/balance')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setBalance(data.balance)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    try {
      setShowPointer(localStorage.getItem(STORAGE_KEY) !== '1')
    } catch {
      setShowPointer(true)
    }
    const hide = () => setShowPointer(false)
    window.addEventListener(CREATE_MEDIA_TIP_EVENT, hide)
    return () => window.removeEventListener(CREATE_MEDIA_TIP_EVENT, hide)
  }, [])

  if (balance === null) return null

  return (
    <div className="relative mx-3 mb-3">
      {showPointer && (
        <div
          role="status"
          className="absolute left-full top-1/2 ml-3 z-20 w-44 -translate-y-1/2 animate-[pulse_3s_ease-in-out_infinite]"
        >
          <div className="relative rounded-lg bg-violet-500 text-white px-3 py-1.5 shadow-lg">
            <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 rotate-45 bg-violet-500" />
            <p className="text-xs font-medium leading-snug">Used for videos &amp; images 🎬</p>
          </div>
        </div>
      )}
      <Link
        href="/dashboard/workspace?tab=plan"
        title="Credits for image/video generation -- click to buy more"
        className="flex items-center justify-between rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-300 hover:border-zinc-500 hover:text-white transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <span>✨</span> Credits
        </span>
        <span className="font-semibold">{balance.toLocaleString()}</span>
      </Link>
    </div>
  )
}
