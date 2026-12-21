import type { Person } from '../../../shared/matching/types'

export type Profile = Person & {
  name: string
  age: number
  occupation: string
  bio: string
  photo?: string
  deposit: number
  furnishing: string
  listingPhotos: string[]
}
export const areas = ['Kalyanpur', 'Kakadeo', 'Swaroop Nagar', 'Civil Lines', 'Kidwai Nagar', 'Indira Nagar']
export const today = () => new Date().toISOString().slice(0, 10)
export const emptyProfile = (): Profile => ({
  id: 'demo-me', role: 'seeker', gender: 'woman', genderPreference: 'any',
  city: 'Kanpur', areas: ['Kalyanpur'], budget: [5000, 10000], date: today(),
  answers: {}, name: '', age: 21, occupation: '', bio: '', deposit: 0,
  furnishing: 'Furnished', listingPhotos: [], visible: true,
})

// Fictional examples for trying discovery without a live backend.
const photos = [
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1000',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1000',
  'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1000',
]
export const candidates: (Profile & { likedMe: boolean })[] = [
  ['Aditi', 'woman', 'host', 'night', 'nighttime_party'],
  ['Kabir', 'man', 'roommate_finder', 'normal', 'balanced'],
  ['Meera', 'woman', 'host', 'early', 'chill'],
  ['Rohan', 'man', 'find_flat_together', 'night', 'daytime_party'],
  ['Sara', 'woman', 'find_flat_together', 'normal', 'balanced'],
  ['Dev', 'man', 'find_flat_together', 'early', 'focused'],
  ['Nisha', 'woman', 'seeker', 'normal', 'chill'],
  ['Arjun', 'man', 'seeker', 'night', 'balanced'],
].map(([name, gender, role, sleep, mood], i) => ({
  ...emptyProfile(), id: 'demo-' + i, name, gender: gender as Profile['gender'],
  role: role as Profile['role'], age: 21 + i % 4,
  occupation: i % 2 ? 'Young professional' : 'College student',
  bio: i % 2 ? 'Looking for a peaceful, friendly place in Kanpur.' : 'Coffee, good playlists and a tidy home.',
  areas: ['Kalyanpur'], budget: role === 'host' || role === 'roommate_finder' ? [7500, 7500] : [6000, 9500],
  photo: photos[i % photos.length], listingPhotos: [photos[i % photos.length]],
  answers: {
    sleep: { value: sleep }, cleanliness: { value: i % 3 + 3 },
    social_mood: { value: mood }, food: { value: 'veg' }, noise: { value: 3 },
  },
  likedMe: i % 2 === 0,
}))
