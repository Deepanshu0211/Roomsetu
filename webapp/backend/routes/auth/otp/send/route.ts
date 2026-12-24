import { z } from 'zod'
import { generateAndStoreOtp, isValidPhone } from '@backend/india/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const sendSchema = z.object({
  phone: z.string().trim().refine(isValidPhone, 'Enter a valid phone number.'),
})

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Expected a JSON payload with phone.' }, { status: 400 })
  }

  const parsed = sendSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: 'Enter a valid phone number.' }, { status: 400 })
  }

  const result = generateAndStoreOtp(parsed.data.phone)
  if (!result.success) {
    const headers: HeadersInit = result.retryAfterSeconds
      ? { 'Retry-After': String(result.retryAfterSeconds) }
      : {}
    return Response.json(
      { error: result.error || 'Could not send OTP.' },
      { status: 429, headers },
    )
  }

  const responseBody: {
    success: true
    expiresAt?: number
    demoOtp?: string
  } = {
    success: true,
    expiresAt: result.expiresAt,
  }

  // Expose the generated OTP only outside production so demo login works without an SMS gateway.
  if (process.env.NODE_ENV !== 'production') {
    responseBody.demoOtp = result.code
  }

  return Response.json(responseBody)
}
