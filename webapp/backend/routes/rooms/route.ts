import { createRoom, listRooms, roomInputSchema } from '@backend/india/server'
import { checkActionRateLimit, requireAuth, ROOM_CREATE_MAX_PER_HOUR } from '@backend/india/auth'
import type { Room } from '@shared/india/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const auth = requireAuth(request)
  if (!auth.ok) return auth.response

  const params = new URL(request.url).searchParams
  const rawRent = params.get('maxRent')
  const maxRent = rawRent ? Number(rawRent) : undefined
  const offset = Number(params.get('offset') || 0)
  const type = params.get('type') || undefined
  if (type && !['room', 'flat', 'pg', 'hostel'].includes(type)) {
    return Response.json({ error: 'Invalid property type.' }, { status: 400 })
  }
  if (maxRent !== undefined && (!Number.isInteger(maxRent) || maxRent < 1)) {
    return Response.json({ error: 'Enter a valid maximum rent.' }, { status: 400 })
  }
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return Response.json({ error: 'Invalid page offset.' }, { status: 400 })
  }
  const rooms = listRooms({
    state: params.get('state')?.slice(0, 100),
    city: params.get('city')?.slice(0, 80),
    area: params.get('area')?.slice(0, 100), type: type as Room['type'] | undefined, maxRent, offset,
  })
  return Response.json({ rooms })
}
export async function POST(request: Request) {
  const auth = requireAuth(request)
  if (!auth.ok) return auth.response

  const limit = checkActionRateLimit('room-create', auth.session.sub, ROOM_CREATE_MAX_PER_HOUR)
  if (!limit.allowed) {
    return Response.json(
      { error: `Too many listings created. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    )
  }

  let body: unknown
  try { body = await request.json() } catch {
    return Response.json({ error: 'Expected a JSON listing.' }, { status: 400 })
  }
  const parsed = roomInputSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: 'Check the listing fields and try again.', fields: parsed.error.flatten().fieldErrors }, { status: 400 })
  }
  return Response.json({ room: createRoom(parsed.data, auth.session.sub) }, { status: 201 })
}
