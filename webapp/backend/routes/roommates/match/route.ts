import { listRoommates } from '@backend/india/server'
import { roommateSearchSchema } from '@backend/india/roommate-validation'
import { scoreMatch } from '@shared/matching/score'
import type { Person } from '@shared/matching/types'

export const runtime = 'nodejs'
export async function POST(request: Request) {
  let body: unknown
  try { body = await request.json() } catch {
    return Response.json({ error: 'Expected preferences.' }, { status: 400 })
  }
  const parsed = roommateSearchSchema.safeParse(body)
  if (!parsed.success) return Response.json({ error: 'Check your preferences.' }, { status: 400 })
  const q = parsed.data
  const seeker: Person = {
    id: 'searcher', role: 'find_flat_together', gender: q.gender, genderPreference: q.preference,
    city: q.city, areas: [q.area], budget: [q.minRent, q.maxRent], date: q.date, answers: q.answers,
  }
  const results = listRoommates(q.state, q.city).flatMap(profile => {
    const person: Person = {
      id: profile.id, role: 'find_flat_together', gender: profile.gender, genderPreference: profile.preference,
      city: profile.city, areas: [profile.area], budget: [profile.minRent, profile.maxRent],
      date: profile.date, answers: profile.answers,
    }
    const result = scoreMatch(seeker, person)
    return result.eligible ? [{ profile, result }] : []
  }).sort((a, b) => (b.result.score ?? -1) - (a.result.score ?? -1))
  return Response.json({ results })
}
