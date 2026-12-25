import { z } from 'zod'
import {
  ADMIN_LOGIN_MAX_PER_HOUR,
  buildSessionCookie,
  checkActionRateLimit,
  createSessionToken,
  verifyAdminPassword,
} from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const adminLoginSchema = z.object({
  password: z.string().min(1).max(200),
})

export async function POST(request: Request) {
  if (!process.env.ROOMSETU_ADMIN_PASSWORD) {
    return Response.json(
      { error: 'Admin access is not configured on this server. Set ROOMSETU_ADMIN_PASSWORD.' },
      { status: 503 },
    )
  }

  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const limit = checkActionRateLimit('admin-login', forwardedFor, ADMIN_LOGIN_MAX_PER_HOUR)
  if (!limit.allowed) {
    return Response.json(
      { error: `Too many admin login attempts. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Expected JSON payload.' }, { status: 400 })
  }

  const parsed = adminLoginSchema.safeParse(body)
  if (!parsed.success || !verifyAdminPassword(parsed.data.password)) {
    return Response.json({ error: 'Incorrect password.' }, { status: 401 })
  }

  const { token, payload } = createSessionToken({
    sub: 'admin',
    phoneHash: 'admin',
    userType: 'admin',
    name: 'Administrator',
    rememberMe: false,
  })

  return Response.json(
    {
      success: true,
      expiresAt: payload.exp,
      user: {
        id: payload.sub,
        name: payload.name,
        userType: payload.userType,
      },
    },
    {
      headers: {
        'Set-Cookie': buildSessionCookie(token, payload.exp),
      },
    },
  )
}
