import { buildClearSessionCookie } from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST() {
  return Response.json(
    { success: true },
    {
      headers: {
        'Set-Cookie': buildClearSessionCookie(),
      },
    },
  )
}
