import { getRoom } from '@backend/india/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const room = getRoom((await context.params).id)
  return room ? Response.json({ room }) : Response.json({ error: 'Listing not found.' }, { status: 404 })
}
