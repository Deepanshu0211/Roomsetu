import { Platform } from 'react-native'
import type { Room, RoomInput, Roommate, RoommateInput } from '../../../shared/india/types'
import type { Answers, Gender, Preference } from '../../../shared/matching/types'
import type { MatchScore } from '../../../shared/matching/score'
import type { IndianState } from '../../../shared/india/locations'

// A physical phone needs the computer's reachable LAN address.
export const apiBase = (process.env.EXPO_PUBLIC_ROOMSETU_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000')).replace(/\/$/, '')
export function roomPhoto(url: string) {
  return url.startsWith('/') ? apiBase + url : url || apiBase + '/flat-bedroom.jpg'
}
export async function fetchRooms(query: URLSearchParams): Promise<Room[]> {
  const res = await fetch(apiBase + '/api/rooms?' + query.toString())
  if (!res.ok) throw new Error('Could not load rooms.')
  return (await res.json()).rooms
}
export async function publishRoom(input: RoomInput): Promise<Room> {
  const res = await fetch(apiBase + '/api/rooms', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Could not publish listing.')
  return data.room
}
export type MatchRequest = {
  state: IndianState; city: string; area: string; minRent: number; maxRent: number
  date: string; gender: Gender; preference: Preference; answers: Answers
}
export type MatchResult = { room: Room; result: Extract<MatchScore, { eligible: true }> }
export async function fetchMatches(input: MatchRequest): Promise<MatchResult[]> {
  const res = await fetch(apiBase + '/api/matches', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error('Check your preferences and server connection.')
  return (await res.json()).results
}
export type RoommateResult = { profile: Roommate; result: Extract<MatchScore, { eligible: true }> }
export async function roommateRequest(input: RoommateInput, publish: boolean): Promise<RoommateResult[]> {
  const res = await fetch(apiBase + (publish ? '/api/roommates' : '/api/roommates/match'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error('Check your details and server connection.')
  const data = await res.json()
  return publish ? [] : data.results
}
