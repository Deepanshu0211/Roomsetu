import {
  buildClearSessionCookie,
  extractTokenFromRequest,
  revokeSessionToken,
} from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const token = extractTokenFromRequest(request)
  if (token) revokeSessionToken(token)
  return Response.json(
    { success: true },
    {
      headers: {
        'Set-Cookie': buildClearSessionCookie(),
      },
    },
  )
}
