import { z } from 'zod'
import {
  buildSessionCookie,
  createSessionToken,
  isValidPhone,
  maskPhone,
  verifyStoredOtp,
} from '@backend/india/auth'
import { createServerUser, getUserByPhoneHash } from '@backend/india/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const verifySchema = z.object({
  phone: z.string().trim().refine(isValidPhone, 'Enter a valid phone number.'),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits.'),
  mode: z.enum(['login', 'register']).optional(),
  rememberMe: z.boolean().optional(),
  // Registration fields only used when mode === 'register' and no existing account exists.
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2).max(80).optional(),
  userType: z.enum(['student', 'landlord']).optional(),
  college: z.string().trim().max(120).optional(),
  course: z.string().trim().max(120).optional(),
})

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Expected JSON payload.' }, { status: 400 })
  }

  const parsed = verifySchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: 'Enter a valid phone number and 6-digit OTP.' }, { status: 400 })
  }

  const verified = verifyStoredOtp(parsed.data.phone, parsed.data.otp)
  if (!verified.success || !verified.phoneHash) {
    const status = verified.retryAfterSeconds ? 429 : 401
    const headers: HeadersInit = verified.retryAfterSeconds
      ? { 'Retry-After': String(verified.retryAfterSeconds) }
      : {}
    return Response.json(
      { success: false, error: verified.error || 'Invalid OTP.' },
      { status, headers },
    )
  }

  const mode = parsed.data.mode ?? 'login'
  let user = getUserByPhoneHash(verified.phoneHash)

  if (mode === 'register') {
    if (!user) {
      if (!parsed.data.name || !parsed.data.city || !parsed.data.userType) {
        return Response.json(
          { success: false, error: 'Name, city, and account type are required to register.' },
          { status: 400 },
        )
      }
      user = createServerUser({
        phoneHash: verified.phoneHash,
        maskedPhone: maskPhone(parsed.data.phone),
        name: parsed.data.name,
        email: parsed.data.email || undefined,
        city: parsed.data.city,
        userType: parsed.data.userType,
        college: parsed.data.userType === 'student' ? parsed.data.college : undefined,
        course: parsed.data.userType === 'student' ? parsed.data.course : undefined,
      })
    }
  } else if (!user) {
    // Never issue a session cookie for an unregistered account on login.
    return Response.json(
      { success: false, error: 'No account found. Please register first.' },
      { status: 404 },
    )
  }

  // Always derive role, id, and name from the server user record (never trust client claims on login).
  const { token, payload } = createSessionToken({
    sub: user.id,
    phoneHash: user.phoneHash,
    userType: user.userType,
    name: user.name,
    rememberMe: parsed.data.rememberMe,
  })

  return Response.json(
    {
      success: true,
      token,
      expiresAt: payload.exp,
      user: {
        id: user.id,
        name: user.name,
        phone: user.maskedPhone,
        phoneHash: user.phoneHash,
        maskedPhone: user.maskedPhone,
        email: user.email,
        city: user.city,
        userType: user.userType,
        college: user.college,
        course: user.course,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
      },
    },
    {
      headers: {
        'Set-Cookie': buildSessionCookie(token, payload.exp),
      },
    },
  )
}
