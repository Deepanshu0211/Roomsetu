import { z } from 'zod'
import {
  buildSessionCookie,
  createSessionToken,
  isValidPhone,
  maskPhone,
  verifyStoredOtp,
} from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const verifySchema = z.object({
  phone: z.string().trim().refine(isValidPhone, 'Enter a valid phone number.'),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits.'),
  rememberMe: z.boolean().optional(),
  userType: z.enum(['student', 'landlord', 'demo']).optional(),
  name: z.string().trim().max(80).optional(),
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

  const userId = `usr_${verified.phoneHash.slice(0, 16)}`
  const { token, payload } = createSessionToken({
    sub: userId,
    phoneHash: verified.phoneHash,
    userType: parsed.data.userType || 'student',
    name: parsed.data.name || 'RoomSetu User',
    rememberMe: parsed.data.rememberMe,
  })

  return Response.json(
    {
      success: true,
      token,
      expiresAt: payload.exp,
      user: {
        id: payload.sub,
        phoneHash: payload.phoneHash,
        maskedPhone: maskPhone(parsed.data.phone),
        userType: payload.userType,
        name: payload.name,
      },
    },
    {
      headers: {
        'Set-Cookie': buildSessionCookie(token, payload.exp),
      },
    },
  )
}
