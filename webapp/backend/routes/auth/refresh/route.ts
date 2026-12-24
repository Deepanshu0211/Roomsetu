import {
  buildSessionCookie,
  createSessionToken,
  getSessionFromRequest,
} from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const session = getSessionFromRequest(request)
  if (!session) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 })
  }

  const { token, payload } = createSessionToken({
    sub: session.sub,
    phoneHash: session.phoneHash,
    userType: session.userType,
    name: session.name,
    rememberMe: session.rememberMe,
  })

  return Response.json(
    {
      success: true,
      token,
      expiresAt: payload.exp,
    },
    {
      headers: {
        'Set-Cookie': buildSessionCookie(token, payload.exp),
      },
    },
  )
}
