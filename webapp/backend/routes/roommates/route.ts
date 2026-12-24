import { createRoommate, listRoommates } from '@backend/india/server'
import { roommateProfileSchema } from '@backend/india/roommate-validation'
import { requireAuth } from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  const auth = requireAuth(request)
  if (!auth.ok) return auth.response

  const params = new URL(request.url).searchParams
  return Response.json({ profiles: listRoommates(params.get('state')?.slice(0, 100), params.get('city')?.slice(0, 80)) })
}
export async function POST(request: Request) {
  const auth = requireAuth(request)
  if (!auth.ok) return auth.response

  let body: unknown
  try { body = await request.json() } catch {
    return Response.json({ error: 'Expected a profile.' }, { status: 400 })
  }
  const parsed = roommateProfileSchema.safeParse(body)
  if (!parsed.success) return Response.json({ error: 'Check your profile details.' }, { status: 400 })
  return Response.json({ profile: createRoommate(parsed.data) }, { status: 201 })
}
