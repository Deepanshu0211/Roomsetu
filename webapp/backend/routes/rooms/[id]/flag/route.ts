import { z } from 'zod'
import { flagRoom } from '@backend/india/server'
import { checkActionRateLimit, requireAuth, ROOM_FLAG_MAX_PER_HOUR } from '@backend/india/auth'

export const runtime = 'nodejs'
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = requireAuth(request)
  if (!auth.ok) return auth.response

  const limit = checkActionRateLimit('room-flag', auth.session.sub, ROOM_FLAG_MAX_PER_HOUR)
  if (!limit.allowed) {
    return Response.json(
      { error: `Too many reports submitted. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    )
  }

  let body: unknown
  try { body = await request.json() } catch {
    return Response.json({ error: 'Expected a reason.' }, { status: 400 })
  }
  const parsed = z.object({ reason: z.string().trim().min(3).max(500) }).safeParse(body)
  if (!parsed.success) return Response.json({ error: 'Enter a reason.' }, { status: 400 })
  if (!flagRoom((await context.params).id, parsed.data.reason)) {
    return Response.json({ error: 'Listing not found.' }, { status: 404 })
  }
  return Response.json({ ok: true }, { status: 201 })
}
