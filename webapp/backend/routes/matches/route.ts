import { z } from 'zod'
import { indianStates } from '@shared/india/locations'
import { answersSchema, listRooms } from '@backend/india/server'
import { scoreMatch } from '@shared/matching/score'
import type { Person } from '@shared/matching/types'

export const runtime = 'nodejs'
const searchSchema = z.object({
  state: z.enum(indianStates), city: z.string().trim().min(2).max(80),
  area: z.string().trim().max(100),
  minRent: z.number().int().min(0), maxRent: z.number().int().min(1).max(1000000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => {
    const d = new Date(v + 'T00:00:00Z')
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v
  }),
  gender: z.enum(['woman', 'man', 'non_binary', 'other']),
  preference: z.enum(['any', 'women', 'men', 'non_binary']),
  answers: answersSchema,
}).refine(v => v.minRent <= v.maxRent)

export async function POST(request: Request) {
  let body: unknown
  try { body = await request.json() } catch {
    return Response.json({ error: 'Expected search preferences.' }, { status: 400 })
  }
  const parsed = searchSchema.safeParse(body)
  if (!parsed.success) return Response.json({ error: 'Check your search preferences.' }, { status: 400 })
  const q = parsed.data
  const rooms = listRooms({ state: q.state, city: q.city, area: q.area || undefined, maxRent: q.maxRent, limit: 5000 })
  const results = rooms.flatMap(room => {
    const seeker: Person = {
      id: 'searcher', role: 'seeker', gender: q.gender, genderPreference: q.preference,
      city: q.city, areas: [q.area || room.area], budget: [q.minRent, q.maxRent],
      date: q.date, answers: q.answers,
    }
    const host: Person = {
      id: room.id, role: 'host', gender: room.gender || 'other', genderPreference: room.preference,
      city: room.city, areas: [room.area], budget: [room.rent, room.rent],
      date: room.availableFrom, answers: room.answers || {},
    }
    const result = scoreMatch(seeker, host)
    return result.eligible ? [{ room, result }] : []
  }).sort((a, b) => (b.result.score ?? -1) - (a.result.score ?? -1))
  return Response.json({ results })
}
