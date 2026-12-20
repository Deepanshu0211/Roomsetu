export type Role = 'host' | 'seeker' | 'find_flat_together' | 'roommate_finder'
export type Gender = 'woman' | 'man' | 'non_binary' | 'other'
export type Preference = 'any' | 'women' | 'men' | 'non_binary'
export type Question = 'sleep' | 'cleanliness' | 'food' | 'nonveg_kitchen' | 'guests' |
  'smoking' | 'drinking' | 'work_hours' | 'social_mood' | 'noise' | 'budget'
export type Answer = { value: string | number | boolean; dealbreaker?: boolean }
export type Answers = Partial<Record<Question, Answer>>

// Dates use YYYY-MM-DD. Hosts supply a listing, seekers supply preferences.
export type Person = {
  id: string
  role: Role
  gender: Gender
  genderPreference: Preference
  city: string
  areas: string[]
  budget: [number, number]
  date: string
  answers: Answers
  visible?: boolean
}
