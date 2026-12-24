import { Platform } from 'react-native'
import type { Room, RoomInput, Roommate, RoommateInput } from '../../../shared/india/types'
import type { Answers, Gender, Preference } from '../../../shared/matching/types'
import type { MatchScore } from '../../../shared/matching/score'
import type { IndianState } from '../../../shared/india/locations'
import { getSafeImageUrl } from '../../../shared/security/url'

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '10.0.2.2'])

function resolveApiBase(): string {
  const configured = process.env.EXPO_PUBLIC_ROOMSETU_API_URL?.trim()
  if (configured) {
    let parsed: URL
    try {
      parsed = new URL(configured)
    } catch {
      throw new Error('EXPO_PUBLIC_ROOMSETU_API_URL must be a valid URL.')
    }
    const isLoopback = LOOPBACK_HOSTS.has(parsed.hostname)
    if (parsed.protocol === 'https:') {
      return configured.replace(/\/$/, '')
    }
    if (parsed.protocol === 'http:' && __DEV__ && isLoopback) {
      return configured.replace(/\/$/, '')
    }
    throw new Error('EXPO_PUBLIC_ROOMSETU_API_URL must use https:// (http:// is allowed only for loopback in dev).')
  }

  // Prefer HTTPS by default; in dev builds fall back to emulator/localhost loopback over HTTPS or dev-only loopback.
  if (__DEV__) {
    return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://127.0.0.1:3000'
  }
  return 'https://roomsetu.app'
}

export const apiBase = resolveApiBase()

let inMemorySessionToken: string | null = null

export function setApiSessionToken(token: string | null) {
  inMemorySessionToken = token
}

export function clearApiSessionToken() {
  inMemorySessionToken = null
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) }
  if (inMemorySessionToken) {
    headers.Authorization = `Bearer ${inMemorySessionToken}`
  }
  return headers
}

export function roomPhoto(url: string) {
  const fallback = apiBase + '/flat-bedroom.jpg'
  if (!url) return fallback
  const trimmed = url.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return getSafeImageUrl(apiBase + trimmed, fallback, { allowHttp: __DEV__ })
  }
  return getSafeImageUrl(trimmed, fallback, { allowRelative: false, allowHttp: __DEV__ })
}

export async function fetchRooms(query: URLSearchParams): Promise<Room[]> {
  const res = await fetch(apiBase + '/api/rooms?' + query.toString(), {
    headers: authHeaders(),
    credentials: 'include',
  })
  if (res.status === 401) throw new Error('Please sign in to browse rooms.')
  if (!res.ok) throw new Error('Could not load rooms.')
  return (await res.json()).rooms
}

export async function fetchRoomById(id: string, signal?: AbortSignal): Promise<Room> {
  const res = await fetch(apiBase + '/api/rooms/' + encodeURIComponent(id), {
    headers: authHeaders(),
    credentials: 'include',
    signal,
  })
  if (res.status === 401) throw new Error('Please sign in to view this listing.')
  if (!res.ok) throw new Error('Listing could not be loaded.')
  return (await res.json()).room
}

export async function publishRoom(input: RoomInput): Promise<Room> {
  const res = await fetch(apiBase + '/api/rooms', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify(input),
  })
  const data = await res.json()
  if (res.status === 401) throw new Error('Please sign in before publishing a listing.')
  if (!res.ok) throw new Error(data.error || 'Could not publish listing.')
  return data.room
}

export async function flagListing(id: string, reason: string): Promise<void> {
  const res = await fetch(apiBase + '/api/rooms/' + encodeURIComponent(id) + '/flag', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify({ reason }),
  })
  if (res.status === 401) throw new Error('Please sign in before reporting a listing.')
  if (!res.ok) throw new Error('Could not submit report.')
}

export type MatchRequest = {
  state: IndianState; city: string; area: string; minRent: number; maxRent: number
  date: string; gender: Gender; preference: Preference; answers: Answers
}
export type MatchResult = { room: Room; result: Extract<MatchScore, { eligible: true }> }

export async function fetchMatches(input: MatchRequest): Promise<MatchResult[]> {
  const res = await fetch(apiBase + '/api/matches', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify(input),
  })
  if (res.status === 401) throw new Error('Please sign in to view vibe matches.')
  if (!res.ok) throw new Error('Check your preferences and server connection.')
  return (await res.json()).results
}

export type RoommateResult = { profile: Roommate; result: Extract<MatchScore, { eligible: true }> }

export async function roommateRequest(input: RoommateInput, publish: boolean): Promise<RoommateResult[]> {
  const res = await fetch(apiBase + (publish ? '/api/roommates' : '/api/roommates/match'), {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify(input),
  })
  if (res.status === 401) throw new Error('Please sign in to continue.')
  if (!res.ok) throw new Error('Check your details and server connection.')
  const data = await res.json()
  return publish ? [] : data.results
}
