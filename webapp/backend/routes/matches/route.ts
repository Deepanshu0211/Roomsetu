import { z } from 'zod'
import { indianStates } from '@shared/india/locations'
import { answersSchema, listRooms } from '@backend/india/server'
import { requireAuth } from '@backend/india/auth'
import {
  MAX_REASONABLE_RENT,
  scoreMatch,
  validateBudgetRange,
  validateDealbreakers,
  validateMatchConstraints,
} from '@shared/matching/score'
import type { Person } from '@shared/matching/types'

export const runtime = 'nodejs'
const searchSchema = z.object({
  state: z.enum(indianStates), city: z.string().trim().min(2).max(80),
  area: z.string().trim().max(100),
  minRent: z.number().int().min(0).max(MAX_REASONABLE_RENT),
  maxRent: z.number().int().min(1).max(MAX_REASONABLE_RENT),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => {
    const d = new Date(v + 'T00:00:00Z')
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v
  }),
  gender: z.enum(['woman', 'man', 'non_binary', 'other']),
  preference: z.enum(['any', 'women', 'men', 'non_binary']),
  answers: answersSchema,
}).refine(v => v.minRent <= v.maxRent, { message: 'Minimum rent cannot exceed maximum rent.' })

export async function POST(request: Request) {
  const auth = requireAuth(request)
  if (!auth.ok) return auth.response

  let body: unknown
  try { body = await request.json() } catch {
    return Response.json({ error: 'Expected search preferences.' }, { status: 400 })
  }
  const parsed = searchSchema.safeParse(body)
  if (!parsed.success) return Response.json({ error: 'Check your search preferences.' }, { status: 400 })
  const q = parsed.data

  // Explicit server-side budget and dealbreaker validation (never trust client-only checks).
  const budgetError = validateBudgetRange(q.minRent, q.maxRent)
  if (budgetError) return Response.json({ error: budgetError }, { status: 400 })
  const dealbreakerError = validateDealbreakers(q.answers)
  if (dealbreakerError) return Response.json({ error: dealbreakerError }, { status: 400 })

  const rooms = listRooms({ state: q.state, city: q.city, area: q.area || undefined, maxRent: q.maxRent, limit: 5000 })
  const results = rooms.flatMap(room => {
    // Hard server-side budget bounds enforcement.
    if (room.rent < q.minRent || room.rent > q.maxRent) return []
    const seeker: Person = {
      id: auth.session.sub, role: 'seeker', gender: q.gender, genderPreference: q.preference,
      city: q.city, areas: [q.area || room.area], budget: [q.minRent, q.maxRent],
      date: q.date, answers: q.answers,
    }
    const host: Person = {
      id: room.id, role: 'host', gender: room.gender || 'other', genderPreference: room.preference,
      city: room.city, areas: [room.area], budget: [room.rent, room.rent],
      date: room.availableFrom, answers: room.answers || {},
    }
    if (validateMatchConstraints(seeker, host) !== null) return []
    const result = scoreMatch(seeker, host)
    return result.eligible ? [{ room, result }] : []
  }).sort((a, b) => (b.result.score ?? -1) - (a.result.score ?? -1))
  return Response.json({ results })
}
