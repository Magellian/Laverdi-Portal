'use client'

import { useEffect, useRef, useState } from 'react'
import CreateMediaTip from './CreateMediaTip'

type ChatMessage = {
  id: string
  role: 'user' | 'agent'
  text: string
}

export default function WebChatPanel({ agentId, agentName }: { agentId: string; agentName: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  // Blink the browser tab title while waiting for a reply, so switching away
  // and back (or just not watching the panel) still shows it's working.
  useEffect(() => {
    if (!sending) return
    const originalTitle = document.title
    let showThinking = true
    document.title = '💬 Thinking...'
    const interval = setInterval(() => {
      showThinking = !showThinking
      document.title = showThinking ? '💬 Thinking...' : originalTitle
    }, 1000)
    return () => {
      clearInterval(interval)
      document.title = originalTitle
    }
  }, [sending])

  async function send() {
    const text = input.trim()
    if (!text || sending) return

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', text }
    setMessages((m) => [...m, userMsg])
    setInput('')
    setSending(true)
    setError(null)

    try {
      const res = await fetch(`/api/agents/${agentId}/webchat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      setMessages((m) => [...m, { id: crypto.randomUUID(), role: 'agent', text: data.reply }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex flex-col rounded-lg border border-zinc-800 bg-zinc-950 h-[520px]">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          <span className="text-sm font-medium text-white">{agentName}</span>
        </div>
        <a
          href={`/agent/${agentId}/native/chat`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          Open Native Hermes Terminal →
        </a>
      </div>

      <CreateMediaTip />

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <p className="text-sm text-zinc-500">Say hello to get started.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-white text-black'
                  : 'bg-zinc-800 text-zinc-100 border border-zinc-700'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-zinc-800 border border-zinc-700 text-zinc-400">
              <span>Thinking</span>
              <span className="flex gap-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce" />
              </span>
            </div>
          </div>
        )}
        {error && <p className="text-xs text-red-400">{error}</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
        className="flex items-center gap-2 border-t border-zinc-800 p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message…"
          className="flex-1 rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
          disabled={sending}
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="rounded-lg bg-white text-black px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-40 transition-colors"
        >
          Send
        </button>
      </form>
    </div>
  )
}
