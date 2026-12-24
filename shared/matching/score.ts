import { matchingConfig } from './config.ts'
import type { Answers, Person, Preference, Gender, Question } from './types.ts'

type Matrix = Record<string, Record<string, number>>

// Matrices are symmetric. Identical answers always score 1.
const matrices: Partial<Record<Question, Matrix>> = {
  sleep: {
    early: { normal: 0.7, night: 0.1 }, normal: { night: 0.7 },
  },
  food: {
    veg: { eggetarian: 0.7, non_veg: 0.3 }, eggetarian: { non_veg: 0.7 },
    no_preference: { veg: 1, eggetarian: 1, non_veg: 1 },
  },
  guests: {
    never: { rarely: 0.8, sometimes: 0.4, often: 0 },
    rarely: { sometimes: 0.7, often: 0.3 }, sometimes: { often: 0.7 },
  },
  smoking: { no: { outside_only: 0.5, yes: 0 }, outside_only: { yes: 0.5 } },
  drinking: { no: { occasionally: 0.7, yes: 0.2 }, occasionally: { yes: 0.7 } },
  work_hours: {
    day: { evening: 0.6, night: 0.2, irregular: 0.4, work_from_home: 0.7 },
    evening: { night: 0.6, irregular: 0.4, work_from_home: 0.6 },
    night: { irregular: 0.5, work_from_home: 0.4 }, irregular: { work_from_home: 0.6 },
  },
  social_mood: {
    daytime_party: { nighttime_party: 0.4, balanced: 0.7, chill: 0.3, focused: 0.2 },
    nighttime_party: { balanced: 0.7, chill: 0.2, focused: 0.2 },
    balanced: { chill: 0.8, focused: 0.5 }, chill: { focused: 0.7 },
  },
}

const labels: Partial<Record<Question, string>> = {
  sleep: 'sleep schedules', cleanliness: 'cleanliness levels', food: 'food preferences',
  guests: 'guest preferences', smoking: 'smoking preferences', drinking: 'drinking preferences',
  work_hours: 'work hours', social_mood: 'social moods', noise: 'noise tolerance',
}
const socialChips: Record<string, string> = {
  daytime_party: 'Both enjoy daytime parties', nighttime_party: 'Both enjoy nighttime parties',
  balanced: 'Both prefer a balanced social life', chill: 'Both are chill homebodies',
  focused: 'Both prefer a focused lifestyle',
}

function similarity(question: Question, a: string | number | boolean, b: string | number | boolean): number {
  if (a === b) return 1
  if (question === 'cleanliness' || question === 'noise') {
    return typeof a === 'number' && typeof b === 'number' ? Math.max(0, 1 - Math.abs(a - b) / 4) : 0
  }
  const matrix = matrices[question]
  return matrix?.[String(a)]?.[String(b)] ?? matrix?.[String(b)]?.[String(a)] ?? 0
}

function accepts(preference: Preference, gender: Gender): boolean {
  return preference === 'any' || (preference === 'women' && gender === 'woman') ||
    (preference === 'men' && gender === 'man') || (preference === 'non_binary' && gender === 'non_binary')
}

function dayNumber(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN
  const timestamp = Date.parse(date + 'T00:00:00Z')
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === date
    ? timestamp / 86400000 : NaN
}
const isProvider = (p: Person) => p.role === 'host' || p.role === 'roommate_finder'
const normalize = (s: string) => s.trim().toLowerCase()

// Return the first reason a pair cannot match, or null if it is eligible.
export function filterReason(a: Person, b: Person, blocked = false): string | null {
  if (a.id === b.id || blocked || a.visible === false || b.visible === false) return 'Unavailable profile'
  const providerPair = (isProvider(a) && b.role === 'seeker') || (isProvider(b) && a.role === 'seeker')
  if (!providerPair && !(a.role === 'find_flat_together' && b.role === 'find_flat_together')) return 'Role mismatch'
  if (!accepts(a.genderPreference, b.gender) || !accepts(b.genderPreference, a.gender)) return 'Gender preference'
  if (normalize(a.city) !== normalize(b.city)) return 'City mismatch'
  if (!a.areas.some(x => b.areas.some(y => normalize(x) === normalize(y)))) return 'Area mismatch'
  if (Math.max(a.budget[0], b.budget[0]) > Math.min(a.budget[1], b.budget[1])) return 'Budget mismatch'
  const ad = dayNumber(a.date), bd = dayNumber(b.date)
  if (!Number.isFinite(ad) || !Number.isFinite(bd)) return 'Invalid date'
  const gap = isProvider(a) ? ad - bd : isProvider(b) ? bd - ad : Math.abs(ad - bd)
  if (gap > matchingConfig.dateWindowDays) return 'Date mismatch'
  for (const key of Object.keys(a.answers) as Question[]) {
    const x = a.answers[key], y = b.answers[key]
    if (x && y && (x.dealbreaker || y.dealbreaker) && x.value !== y.value) return `Dealbreaker: ${key}`
  }
  return null
}

export type MatchScore = { eligible: false; reason: string } | {
  eligible: true; score: number | null; reasons: string[]; headsUp: string | null
}

// Pure function: the same inputs always produce the same result.
export function scoreMatch(a: Person, b: Person, blocked = false): MatchScore {
  const reason = filterReason(a, b, blocked)
  if (reason) return { eligible: false, reason }
  let points = 0, total = 0
  const details: { key: Question; similarity: number; weight: number }[] = []
  for (const key of Object.keys(matchingConfig.weights) as (keyof typeof matchingConfig.weights)[]) {
    const x = a.answers[key], y = b.answers[key], weight = matchingConfig.weights[key]
    if (!x || !y || weight <= 0) continue
    const sim = similarity(key, x.value, y.value)
    points += sim * weight
    total += weight
    details.push({ key, similarity: sim, weight })
  }
  const reasons = details.filter(d => d.similarity >= 0.8)
    .sort((x, y) => y.similarity - x.similarity || y.weight - x.weight)
    .slice(0, 3).map(d => d.key === 'social_mood' && d.similarity === 1 && socialChips[String(a.answers.social_mood?.value)]
      ? socialChips[String(a.answers.social_mood?.value)] : `Similar ${labels[d.key]}`)
  const difference = [...details].filter(d => d.similarity < 1)
    .sort((x, y) => x.similarity - y.similarity || y.weight - x.weight)[0]
  return {
    eligible: true, score: total ? Math.round(100 * points / total) : null, reasons,
    headsUp: difference ? `Different ${labels[difference.key]}` : null,
  }
}

export const MAX_REASONABLE_RENT = 1_000_000

export function validateBudgetRange(minRent: number, maxRent: number): string | null {
  if (!Number.isFinite(minRent) || !Number.isFinite(maxRent)) return 'Budget values must be finite numbers.'
  if (!Number.isInteger(minRent) || !Number.isInteger(maxRent)) return 'Budget values must be whole numbers.'
  if (minRent < 0) return 'Minimum rent cannot be negative.'
  if (maxRent < 1 || maxRent > MAX_REASONABLE_RENT) return `Maximum rent must be between 1 and ${MAX_REASONABLE_RENT}.`
  if (minRent > maxRent) return 'Minimum rent cannot exceed maximum rent.'
  return null
}

export function validateDealbreakers(answers: Answers): string | null {
  for (const key of Object.keys(answers) as Question[]) {
    const entry = answers[key]
    if (!entry) continue
    if (entry.dealbreaker !== undefined && typeof entry.dealbreaker !== 'boolean') {
      return `Invalid dealbreaker flag for ${key}.`
    }
    const validType = typeof entry.value === 'string' || typeof entry.value === 'number' || typeof entry.value === 'boolean'
    if (!validType) return `Invalid answer value for ${key}.`
  }
  return null
}

export function validateMatchConstraints(a: Person, b: Person, blocked = false): string | null {
  const budgetError = validateBudgetRange(a.budget[0], a.budget[1])
  if (budgetError) return budgetError
  const targetBudgetError = validateBudgetRange(b.budget[0], b.budget[1])
  if (targetBudgetError) return targetBudgetError
  const dealbreakerErrorA = validateDealbreakers(a.answers)
  if (dealbreakerErrorA) return dealbreakerErrorA
  const dealbreakerErrorB = validateDealbreakers(b.answers)
  if (dealbreakerErrorB) return dealbreakerErrorB
  return filterReason(a, b, blocked)
}

export function rankMatches<T extends Person>(person: Person, candidates: T[], blockedIds: string[] = []) {
  return candidates.map(candidate => ({ candidate, result: scoreMatch(person, candidate, blockedIds.includes(candidate.id)) }))
    .filter((entry): entry is { candidate: T; result: Extract<MatchScore, { eligible: true }> } => entry.result.eligible)
    .sort((a, b) => (b.result.score ?? -1) - (a.result.score ?? -1) || a.candidate.id.localeCompare(b.candidate.id))
}
