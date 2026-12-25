import assert from 'node:assert/strict'
import test from 'node:test'
import {
  __resetAuthStoresForTest,
  checkActionRateLimit,
  createSessionToken,
  generateAndStoreOtp,
  hashPhone,
  maskPhone,
  OTP_MAX_REQUESTS_PER_HOUR,
  requireAuth,
  revokeSessionToken,
  verifyAdminPassword,
  verifySessionToken,
  verifyStoredOtp,
} from '../../webapp/backend/india/auth.ts'
import { getSafeImageUrl, isValidImageUrl } from './url.ts'
import {
  validateBudgetRange,
  validateDealbreakers,
  validateMatchConstraints,
} from '../matching/score.ts'

test('OTP generation is random, rejects hardcoded 123456, and is single-use', () => {
  __resetAuthStoresForTest()
  const phone = '+919876543210'
  const sent = generateAndStoreOtp(phone)
  assert.equal(sent.success, true)
  assert.match(sent.code, /^\d{6}$/)
  if (sent.code !== '123456') {
    const hardcoded = verifyStoredOtp(phone, '123456')
    assert.equal(hardcoded.success, false)
  }
  const ok = verifyStoredOtp(phone, sent.code)
  assert.equal(ok.success, true)
  // Cannot reuse an OTP after successful verification
  const reused = verifyStoredOtp(phone, sent.code)
  assert.equal(reused.success, false)
})

test('OTP rate limiting blocks requests beyond hourly limit', () => {
  __resetAuthStoresForTest()
  const phone = '+919111111111'
  for (let i = 0; i < OTP_MAX_REQUESTS_PER_HOUR; i++) {
    const res = generateAndStoreOtp(phone)
    assert.equal(res.success, true)
  }
  const blocked = generateAndStoreOtp(phone)
  assert.equal(blocked.success, false)
  assert.ok(blocked.retryAfterSeconds && blocked.retryAfterSeconds > 0)
})

test('OTP brute-force protection enforces 5-minute cooldown after 3 invalid attempts', () => {
  __resetAuthStoresForTest()
  const phone = '+919222222222'
  const sent = generateAndStoreOtp(phone)
  assert.equal(sent.success, true)
  const wrongCode = sent.code === '000000' ? '999999' : '000000'
  let lastResult
  for (let i = 0; i < 3; i++) {
    lastResult = verifyStoredOtp(phone, wrongCode)
    assert.equal(lastResult.success, false)
  }
  assert.ok(lastResult.retryAfterSeconds && lastResult.retryAfterSeconds >= 299)
  const duringLockout = generateAndStoreOtp(phone)
  assert.equal(duringLockout.success, false)
})

test('Session tokens verify valid payload, reject tampering, and mask phones', () => {
  const phone = '+919876543210'
  const masked = maskPhone(phone)
  assert.ok(!masked.includes('9876543210'))
  assert.ok(masked.endsWith('3210'))

  const { token, payload } = createSessionToken({
    sub: 'usr_test',
    phoneHash: hashPhone(phone),
    userType: 'student',
    name: 'Test User',
    rememberMe: false,
  })
  const verified = verifySessionToken(token)
  assert.equal(verified?.sub, payload.sub)
  assert.equal(verifySessionToken(token + 'x'), null)
})

test('requireAuth returns 401 without token and passes with Bearer token', () => {
  const unauth = requireAuth(new Request('http://localhost:3000/api/rooms'))
  assert.equal(unauth.ok, false)
  assert.equal(unauth.response.status, 401)

  const { token } = createSessionToken({
    sub: 'usr_auth',
    phoneHash: hashPhone('+919876543210'),
    userType: 'landlord',
    name: 'Owner',
  })
  const auth = requireAuth(
    new Request('http://localhost:3000/api/rooms', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  )
  assert.equal(auth.ok, true)
})

test('Logout token revocation invalidates copied HMAC tokens immediately', () => {
  __resetAuthStoresForTest()
  const { token } = createSessionToken({
    sub: 'usr_revoke',
    phoneHash: hashPhone('+919876543210'),
    userType: 'student',
    name: 'Revoke Test',
  })
  assert.ok(verifySessionToken(token))
  revokeSessionToken(token)
  assert.equal(verifySessionToken(token), null)
})

test('Action rate limit and server admin password verification work properly', () => {
  __resetAuthStoresForTest()
  assert.equal(checkActionRateLimit('test', 'actor-1', 2).allowed, true)
  assert.equal(checkActionRateLimit('test', 'actor-1', 2).allowed, true)
  const blocked = checkActionRateLimit('test', 'actor-1', 2)
  assert.equal(blocked.allowed, false)

  const prev = process.env.ROOMSETU_ADMIN_PASSWORD
  try {
    process.env.ROOMSETU_ADMIN_PASSWORD = 'strong-test-password-123'
    assert.equal(verifyAdminPassword('strong-test-password-123'), true)
    assert.equal(verifyAdminPassword('admin123'), false)
    delete process.env.ROOMSETU_ADMIN_PASSWORD
    assert.equal(verifyAdminPassword('strong-test-password-123'), false)
  } finally {
    if (prev !== undefined) process.env.ROOMSETU_ADMIN_PASSWORD = prev
    else delete process.env.ROOMSETU_ADMIN_PASSWORD
  }
})

test('Image URL validator blocks dangerous schemes and accepts safe URLs', () => {
  assert.equal(isValidImageUrl('https://example.com/room.jpg'), true)
  assert.equal(isValidImageUrl('/flat-bedroom.jpg'), true)
  assert.equal(isValidImageUrl('javascript:alert(1)'), false)
  assert.equal(isValidImageUrl('data:text/html,<script>alert(1)</script>'), false)
  assert.equal(isValidImageUrl('vbscript:msgbox(1)'), false)
  assert.equal(isValidImageUrl('//evil.com/x.jpg'), false)
  assert.equal(isValidImageUrl('https://user:pass@example.com/x.jpg'), false)
  assert.equal(isValidImageUrl('/../secret.jpg'), false)
  assert.equal(isValidImageUrl('http://example.com/a.jpg', { allowHttp: false }), false)
  assert.equal(
    getSafeImageUrl('javascript:alert(1)', '/flat-bedroom.jpg'),
    '/flat-bedroom.jpg',
  )
})

test('Server budget and dealbreaker validation reject invalid inputs', () => {
  assert.equal(validateBudgetRange(5000, 10000), null)
  assert.ok(validateBudgetRange(12000, 8000))
  assert.ok(validateBudgetRange(-1, 5000))
  assert.ok(validateBudgetRange(100, 99999999))
  assert.equal(validateDealbreakers({ sleep: { value: 'early', dealbreaker: true } }), null)

  const seeker = {
    id: 'a',
    role: 'seeker',
    gender: 'woman',
    genderPreference: 'any',
    city: 'Kanpur',
    areas: ['Kalyanpur'],
    budget: [5000, 9000],
    date: '2026-12-25',
    answers: { smoking: { value: 'no', dealbreaker: true } },
  }
  const hostConflict = {
    id: 'b',
    role: 'host',
    gender: 'woman',
    genderPreference: 'any',
    city: 'Kanpur',
    areas: ['Kalyanpur'],
    budget: [7000, 7000],
    date: '2026-12-25',
    answers: { smoking: { value: 'yes', dealbreaker: false } },
  }
  assert.equal(validateMatchConstraints(seeker, hostConflict), 'Dealbreaker: smoking')
  const hostTooExpensive = { ...hostConflict, budget: [15000, 15000], answers: {} }
  assert.equal(validateMatchConstraints(seeker, hostTooExpensive), 'Budget mismatch')
})
