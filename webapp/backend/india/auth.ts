import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'

export const SESSION_COOKIE_NAME = 'roomsetu_session'
export const OTP_TTL_MS = 5 * 60 * 1000 // 5 minutes
export const OTP_MAX_REQUESTS_PER_HOUR = 5
export const OTP_RATE_WINDOW_MS = 60 * 60 * 1000 // 1 hour
export const OTP_MAX_VERIFY_ATTEMPTS = 5
export const OTP_LOCKOUT_BASE_MS = 30 * 1000 // 30s base backoff, doubles per failure streak
export const SESSION_DEFAULT_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
export const SESSION_REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
export const DEMO_USER_ID = 'demo-user'

export interface SessionPayload {
  sub: string
  phoneHash: string
  userType: 'student' | 'landlord' | 'demo'
  name: string
  iat: number
  exp: number
  rememberMe: boolean
}

interface OtpRecord {
  codeHash: string
  expiresAt: number
  attempts: number
}

interface RateLimitRecord {
  requests: number[]
  failedVerifications: number
  lockedUntil: number
}

type AuthGlobal = typeof globalThis & {
  __roomsetuSessionSecret?: string
  __roomsetuOtpStore?: Map<string, OtpRecord>
  __roomsetuOtpRateLimit?: Map<string, RateLimitRecord>
}

const g = globalThis as AuthGlobal

function getSessionSecret(): string {
  const envSecret = process.env.ROOMSETU_SESSION_SECRET
  if (envSecret && envSecret.length >= 32) return envSecret
  if (!g.__roomsetuSessionSecret) {
    g.__roomsetuSessionSecret = randomBytes(32).toString('hex')
  }
  return g.__roomsetuSessionSecret
}

function getOtpStore(): Map<string, OtpRecord> {
  if (!g.__roomsetuOtpStore) g.__roomsetuOtpStore = new Map()
  return g.__roomsetuOtpStore
}

function getRateLimitStore(): Map<string, RateLimitRecord> {
  if (!g.__roomsetuOtpRateLimit) g.__roomsetuOtpRateLimit = new Map()
  return g.__roomsetuOtpRateLimit
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, '')
}

export function isValidPhone(phone: string): boolean {
  const normalized = normalizePhone(phone)
  return /^\+91[6-9]\d{9}$/.test(normalized) || /^\+[1-9]\d{9,14}$/.test(normalized)
}

export function hashPhone(phone: string): string {
  return createHash('sha256').update(normalizePhone(phone)).digest('hex')
}

export function maskPhone(phone: string): string {
  const normalized = normalizePhone(phone)
  if (normalized.length <= 4) return '••••'
  const prefix = normalized.startsWith('+91') ? '+91' : normalized.slice(0, 2)
  const suffix = normalized.slice(-4)
  return `${prefix}${'•'.repeat(Math.max(4, normalized.length - prefix.length - 4))}${suffix}`
}

function hashOtp(phoneKey: string, otp: string): string {
  return createHmac('sha256', getSessionSecret()).update(`${phoneKey}:${otp}`).digest('hex')
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  const bufA = Buffer.from(a, 'hex')
  const bufB = Buffer.from(b, 'hex')
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export function generateAndStoreOtp(phone: string): {
  success: boolean
  code?: string
  expiresAt?: number
  retryAfterSeconds?: number
  error?: string
} {
  if (!isValidPhone(phone)) {
    return { success: false, error: 'Enter a valid phone number.' }
  }

  const now = Date.now()
  const key = hashPhone(phone)
  const rateStore = getRateLimitStore()
  const record = rateStore.get(key) ?? { requests: [], failedVerifications: 0, lockedUntil: 0 }

  if (record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000)
    return {
      success: false,
      retryAfterSeconds,
      error: `Too many failed attempts. Please wait ${retryAfterSeconds}s before trying again.`,
    }
  }

  record.requests = record.requests.filter(ts => now - ts < OTP_RATE_WINDOW_MS)
  if (record.requests.length >= OTP_MAX_REQUESTS_PER_HOUR) {
    const oldest = record.requests[0]
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + OTP_RATE_WINDOW_MS - now) / 1000))
    rateStore.set(key, record)
    return {
      success: false,
      retryAfterSeconds,
      error: `OTP limit reached (${OTP_MAX_REQUESTS_PER_HOUR}/hour). Try again in ${Math.ceil(retryAfterSeconds / 60)} min.`,
    }
  }

  const code = randomInt(100000, 1000000).toString()
  const expiresAt = now + OTP_TTL_MS

  getOtpStore().set(key, {
    codeHash: hashOtp(key, code),
    expiresAt,
    attempts: 0,
  })
  record.requests.push(now)
  rateStore.set(key, record)

  return { success: true, code, expiresAt }
}

export function verifyStoredOtp(phone: string, otp: string): {
  success: boolean
  phoneHash?: string
  retryAfterSeconds?: number
  error?: string
} {
  if (!isValidPhone(phone) || !/^\d{6}$/.test(otp)) {
    return { success: false, error: 'Enter a valid phone number and 6-digit OTP.' }
  }

  const now = Date.now()
  const key = hashPhone(phone)
  const rateStore = getRateLimitStore()
  const rateRecord = rateStore.get(key) ?? { requests: [], failedVerifications: 0, lockedUntil: 0 }

  if (rateRecord.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((rateRecord.lockedUntil - now) / 1000)
    return {
      success: false,
      retryAfterSeconds,
      error: `Too many failed attempts. Please try again in ${retryAfterSeconds}s.`,
    }
  }

  const otpStore = getOtpStore()
  const stored = otpStore.get(key)
  if (!stored) {
    return { success: false, error: 'No active OTP found. Please request a new OTP.' }
  }
  if (now > stored.expiresAt) {
    otpStore.delete(key)
    return { success: false, error: 'OTP expired. Please request a new OTP.' }
  }

  stored.attempts += 1
  const providedHash = hashOtp(key, otp)
  if (!safeEqualHex(stored.codeHash, providedHash)) {
    rateRecord.failedVerifications += 1
    if (stored.attempts >= OTP_MAX_VERIFY_ATTEMPTS || rateRecord.failedVerifications >= OTP_MAX_VERIFY_ATTEMPTS) {
      const exponent = Math.max(0, rateRecord.failedVerifications - OTP_MAX_VERIFY_ATTEMPTS)
      const lockoutMs = Math.min(60 * 60 * 1000, OTP_LOCKOUT_BASE_MS * 2 ** exponent)
      rateRecord.lockedUntil = now + lockoutMs
      otpStore.delete(key)
      rateStore.set(key, rateRecord)
      const retryAfterSeconds = Math.ceil(lockoutMs / 1000)
      return {
        success: false,
        retryAfterSeconds,
        error: `Too many invalid OTP attempts. Locked for ${retryAfterSeconds}s.`,
      }
    }
    otpStore.set(key, stored)
    rateStore.set(key, rateRecord)
    return {
      success: false,
      error: `Invalid OTP. ${OTP_MAX_VERIFY_ATTEMPTS - stored.attempts} attempt(s) remaining.`,
    }
  }

  // One-time use: consume OTP and reset failure streak on success.
  otpStore.delete(key)
  rateRecord.failedVerifications = 0
  rateRecord.lockedUntil = 0
  rateStore.set(key, rateRecord)
  return { success: true, phoneHash: key }
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url')
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8')
}

function signTokenBody(body: string): string {
  return createHmac('sha256', getSessionSecret()).update(body).digest('base64url')
}

export function createSessionToken(params: {
  sub: string
  phoneHash: string
  userType: SessionPayload['userType']
  name: string
  rememberMe?: boolean
}): { token: string; payload: SessionPayload } {
  const now = Date.now()
  const rememberMe = Boolean(params.rememberMe)
  const ttl = rememberMe ? SESSION_REMEMBER_TTL_MS : SESSION_DEFAULT_TTL_MS
  const payload: SessionPayload = {
    sub: params.sub,
    phoneHash: params.phoneHash,
    userType: params.userType,
    name: params.name.slice(0, 80),
    iat: now,
    exp: now + ttl,
    rememberMe,
  }
  const body = base64UrlEncode(JSON.stringify(payload))
  const sig = signTokenBody(body)
  return { token: `${body}.${sig}`, payload }
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [body, sig] = parts
  if (!body || !sig) return null

  const expected = signTokenBody(body)
  const sigBuf = Buffer.from(sig, 'utf8')
  const expBuf = Buffer.from(expected, 'utf8')
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as SessionPayload
    if (!parsed || typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') return null
    if (Date.now() > parsed.exp) return null
    return parsed
  } catch {
    return null
  }
}

export function extractTokenFromRequest(request: Request): string | null {
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim()
    if (token) return token
  }

  const cookieHeader = request.headers.get('cookie')
  if (!cookieHeader) return null
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim()
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue
    const name = trimmed.slice(0, eqIndex)
    if (name === SESSION_COOKIE_NAME) {
      try {
        return decodeURIComponent(trimmed.slice(eqIndex + 1))
      } catch {
        return null
      }
    }
  }
  return null
}

export function getSessionFromRequest(request: Request): SessionPayload | null {
  const token = extractTokenFromRequest(request)
  return verifySessionToken(token)
}

export function requireAuth(
  request: Request,
): { ok: true; session: SessionPayload } | { ok: false; response: Response } {
  const session = getSessionFromRequest(request)
  if (!session) {
    return {
      ok: false,
      response: Response.json({ error: 'Authentication required.' }, { status: 401 }),
    }
  }
  return { ok: true, session }
}

export function buildSessionCookie(token: string, expiresAt: number): string {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export function buildClearSessionCookie(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
}

// Helper strictly for test suites and diagnostics (never exported via HTTP routes).
export function __resetAuthStoresForTest() {
  getOtpStore().clear()
  getRateLimitStore().clear()
}
