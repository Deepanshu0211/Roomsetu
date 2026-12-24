import { getSessionFromRequest } from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const session = getSessionFromRequest(request)
  if (!session) {
    return Response.json({ authenticated: false }, { status: 401 })
  }
  return Response.json({
    authenticated: true,
    expiresAt: session.exp,
    rememberMe: session.rememberMe,
    user: {
      id: session.sub,
      userType: session.userType,
      name: session.name,
    },
  })
}
