import { auth } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getProvisionCallbackSecret, getProvisionerUrl } from '@/lib/provisioning/engine'

/**
 * POST /api/agents/[id]/webchat — Send one message to the agent's simple
 * web chat and get its reply. Talks to the same Hermes session used by
 * Telegram/Dashboard/TUI (continued via the stored session id on the
 * provisioner side), so history is shared rather than a separate thread.
 * Body: { message: string }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json()
  const message = (body?.message || '').toString().trim()

  if (!message) {
    return NextResponse.json({ error: 'message is required' }, { status: 400 })
  }
  if (message.length > 4000) {
    return NextResponse.json({ error: 'Message is too long' }, { status: 400 })
  }

  // Verify ownership
  const instance = await prisma.instance.findFirst({
    where: { id, ownerId: session.user.id },
  })

  if (!instance) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
  }
  if (instance.status !== 'running') {
    return NextResponse.json({ error: 'Agent is not running' }, { status: 409 })
  }

  const provisionerUrl = getProvisionerUrl()

  try {
    const secret = getProvisionCallbackSecret()
    const res = await fetch(`${provisionerUrl}/webchat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${secret}`,
      },
      body: JSON.stringify({
        instanceId: id,
        message,
        sessionId: instance.webchatSessionId || undefined,
      }),
      // A turn can involve real tool calls -- give it real room rather
      // than a typical API timeout.
      signal: AbortSignal.timeout(150_000),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return NextResponse.json(
        { error: err.error || 'The agent could not be reached' },
        { status: 502 }
      )
    }

    const { reply, sessionId } = await res.json()

    if (sessionId && sessionId !== instance.webchatSessionId) {
      await prisma.instance.update({
        where: { id },
        data: { webchatSessionId: sessionId },
      })
    }

    return NextResponse.json({ reply })
  } catch {
    return NextResponse.json(
      { error: 'Provisioner unavailable. Please try again.' },
      { status: 503 }
    )
  }
}
