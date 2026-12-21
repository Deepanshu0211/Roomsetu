import type { IndianState } from './locations'
import type { Answers, Gender } from '../matching/types'
export type RoomType = 'room' | 'flat' | 'pg' | 'hostel'
export type RoomInput = {
  title: string
  description: string
  state: IndianState
  city: string
  area: string
  rent: number
  deposit: number
  type: RoomType
  furnishing: 'unfurnished' | 'semi_furnished' | 'furnished'
  preference: 'any' | 'women' | 'men'
  availableFrom: string
  photoUrl: string
  gender?: Gender
  answers?: Answers
}
export type Room = RoomInput & { id: string; createdAt: string; demo: boolean }
export type RoommateInput = {
  name: string; age: number; bio: string; state: IndianState; city: string; area: string
  minRent: number; maxRent: number; date: string; gender: Gender
  preference: 'any' | 'women' | 'men' | 'non_binary'; answers: Answers
}
export type Roommate = RoommateInput & { id: string; createdAt: string; demo: boolean }
