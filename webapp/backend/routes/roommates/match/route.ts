import { listRoommates } from '@backend/india/server'
import { roommateSearchSchema } from '@backend/india/roommate-validation'
import { requireAuth } from '@backend/india/auth'
import {
  scoreMatch,
  validateBudgetRange,
  validateDealbreakers,
  validateMatchConstraints,
} from '@shared/matching/score'
import type { Person } from '@shared/matching/types'

export const runtime = 'nodejs'
export async function POST(request: Request) {
  const auth = requireAuth(request)
  if (!auth.ok) return auth.response

  let body: unknown
  try { body = await request.json() } catch {
    return Response.json({ error: 'Expected preferences.' }, { status: 400 })
  }
  const parsed = roommateSearchSchema.safeParse(body)
  if (!parsed.success) return Response.json({ error: 'Check your preferences.' }, { status: 400 })
  const q = parsed.data

  const budgetError = validateBudgetRange(q.minRent, q.maxRent)
  if (budgetError) return Response.json({ error: budgetError }, { status: 400 })
  const dealbreakerError = validateDealbreakers(q.answers)
  if (dealbreakerError) return Response.json({ error: dealbreakerError }, { status: 400 })

  const seeker: Person = {
    id: auth.session.sub, role: 'find_flat_together', gender: q.gender, genderPreference: q.preference,
    city: q.city, areas: [q.area], budget: [q.minRent, q.maxRent], date: q.date, answers: q.answers,
  }
  const results = listRoommates(q.state, q.city).flatMap(profile => {
    const person: Person = {
      id: profile.id, role: 'find_flat_together', gender: profile.gender, genderPreference: profile.preference,
      city: profile.city, areas: [profile.area], budget: [profile.minRent, profile.maxRent],
      date: profile.date, answers: profile.answers,
    }
    if (validateMatchConstraints(seeker, person) !== null) return []
    const result = scoreMatch(seeker, person)
    return result.eligible ? [{ profile, result }] : []
  }).sort((a, b) => (b.result.score ?? -1) - (a.result.score ?? -1))
  return Response.json({ results })
}
