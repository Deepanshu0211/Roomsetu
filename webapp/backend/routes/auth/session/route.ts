import { getSessionFromRequest } from '@backend/india/auth'
import { getUserById } from '@backend/india/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const session = getSessionFromRequest(request)
  if (!session) {
    return Response.json({ authenticated: false }, { status: 401 })
  }

  if (session.userType === 'admin') {
    return Response.json({
      authenticated: true,
      expiresAt: session.exp,
      rememberMe: session.rememberMe,
      user: {
        id: session.sub,
        name: session.name,
        userType: 'admin',
      },
    })
  }

  const serverUser = getUserById(session.sub)
  return Response.json({
    authenticated: true,
    expiresAt: session.exp,
    rememberMe: session.rememberMe,
    user: serverUser
      ? {
          id: serverUser.id,
          name: serverUser.name,
          phone: serverUser.maskedPhone,
          phoneHash: serverUser.phoneHash,
          email: serverUser.email,
          city: serverUser.city,
          userType: serverUser.userType,
          college: serverUser.college,
          course: serverUser.course,
          isVerified: serverUser.isVerified,
          createdAt: serverUser.createdAt,
        }
      : {
          id: session.sub,
          userType: session.userType,
          name: session.name,
          phoneHash: session.phoneHash,
        },
  })
}
