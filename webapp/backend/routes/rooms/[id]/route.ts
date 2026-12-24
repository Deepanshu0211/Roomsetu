import { getRoom } from '@backend/india/server'
import { requireAuth } from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = requireAuth(request)
  if (!auth.ok) return auth.response

  const room = getRoom((await context.params).id)
  return room ? Response.json({ room }) : Response.json({ error: 'Listing not found.' }, { status: 404 })
}
