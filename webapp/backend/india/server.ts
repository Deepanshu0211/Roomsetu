import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { indianStates } from '@shared/india/locations'
import type { Room, RoomInput, Roommate, RoommateInput } from '@shared/india/types'
import type { Answers } from '@shared/matching/types'
import { vibeQuestions } from '@shared/india/quiz'
import { isValidImageUrl } from '@shared/security/url'
import { hashPhone, maskPhone } from './auth'

export interface ServerUser {
  id: string
  phoneHash: string
  maskedPhone: string
  name: string
  email?: string
  city: string
  userType: 'student' | 'landlord'
  college?: string
  course?: string
  isVerified: boolean
  createdAt: string
}

export const answersSchema = z.record(z.object({
  value: z.union([z.string().max(50), z.number().min(1).max(5), z.boolean()]),
  dealbreaker: z.boolean().optional(),
})).refine(answers => Object.entries(answers).every(([key, answer]) =>
  vibeQuestions.some(q => q.key === key && q.options.some(([v]) => v === answer.value))))

export const roomInputSchema = z.object({
  title: z.string().trim().min(4).max(100),
  description: z.string().trim().min(10).max(2000),
  state: z.enum(indianStates),
  city: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(100),
  rent: z.number().int().min(1).max(1000000),
  deposit: z.number().int().min(0).max(10000000),
  type: z.enum(['room', 'flat', 'pg', 'hostel']),
  furnishing: z.enum(['unfurnished', 'semi_furnished', 'furnished']),
  preference: z.enum(['any', 'women', 'men']),
  availableFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => {
    const d = new Date(v + 'T00:00:00Z')
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v
  }),
  photoUrl: z.string().trim().max(1000).refine(v => !v || isValidImageUrl(v, { allowRelative: true, allowHttp: true }), {
    message: 'Enter a valid http(s) image URL or relative path.',
  }),
  gender: z.enum(['woman', 'man', 'non_binary', 'other']).optional(),
  answers: answersSchema.optional(),
})

// One connection per server process, reused during development reloads.
const globalDb = globalThis as typeof globalThis & { roomsetuDb?: DatabaseSync }
function database() {
  if (globalDb.roomsetuDb) return globalDb.roomsetuDb
  // Next can start from the repository root or from the frontend directory.
  const cwd = process.cwd()
  const root = path.basename(cwd) === 'frontend' && path.basename(path.dirname(cwd)) === 'webapp'
    ? path.resolve(cwd, '..', '..') : cwd
  const dir = process.env.ROOMSETU_DATA_DIR || path.join(root, '.roomsetu-data')
  mkdirSync(dir, { recursive: true })
  const db = new DatabaseSync(path.join(dir, 'rooms.sqlite'))
  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL,
      state TEXT NOT NULL, city TEXT NOT NULL, area TEXT NOT NULL,
      rent INTEGER NOT NULL, deposit INTEGER NOT NULL, type TEXT NOT NULL,
      furnishing TEXT NOT NULL, preference TEXT NOT NULL, availableFrom TEXT NOT NULL,
      photoUrl TEXT NOT NULL, createdAt TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS rooms_location ON rooms(state, city);
    CREATE INDEX IF NOT EXISTS rooms_rent ON rooms(rent);
    CREATE TABLE IF NOT EXISTS room_flags (
      id TEXT PRIMARY KEY, roomId TEXT NOT NULL, reason TEXT NOT NULL, createdAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS roommates (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, age INTEGER NOT NULL, bio TEXT NOT NULL,
      state TEXT NOT NULL, city TEXT NOT NULL, area TEXT NOT NULL,
      minRent INTEGER NOT NULL, maxRent INTEGER NOT NULL, date TEXT NOT NULL,
      gender TEXT NOT NULL, preference TEXT NOT NULL, answers TEXT NOT NULL,
      createdAt TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS roommates_location ON roommates(state, city);
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      phoneHash TEXT NOT NULL UNIQUE,
      maskedPhone TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      city TEXT NOT NULL,
      userType TEXT NOT NULL,
      college TEXT,
      course TEXT,
      isVerified INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL
    );
  `)
  // Add fields to databases created by the first nationwide preview.
  const columns = db.prepare('PRAGMA table_info(rooms)').all().map(c => c.name)
  if (!columns.includes('gender')) db.exec("ALTER TABLE rooms ADD COLUMN gender TEXT NOT NULL DEFAULT 'other'")
  if (!columns.includes('answers')) db.exec("ALTER TABLE rooms ADD COLUMN answers TEXT NOT NULL DEFAULT '{}'")
  if (!columns.includes('ownerId')) db.exec("ALTER TABLE rooms ADD COLUMN ownerId TEXT")
  if (!db.prepare("SELECT key FROM app_meta WHERE key = 'demo-users-seeded'").get()) {
    const demoUsers = [
      { id: 'demo-landlord-1', phone: '+919876543210', name: 'Rajesh Kumar', city: 'Prayagraj', userType: 'landlord' as const },
      { id: 'demo-landlord-2', phone: '+919876543211', name: 'Sunita Devi', city: 'Prayagraj', userType: 'landlord' as const },
      { id: 'demo-landlord-3', phone: '+919999999999', name: 'Demo Landlord', city: 'Delhi', userType: 'landlord' as const },
      { id: 'demo-student-1', phone: '+919111111111', name: 'Rahul Verma', city: 'Prayagraj', userType: 'student' as const, college: 'IIIT Allahabad', course: 'B.Tech CSE' },
      { id: 'demo-student-2', phone: '+919222222222', name: 'Priya Singh', city: 'Delhi', userType: 'student' as const, college: 'Delhi University', course: 'B.Com Honours' },
      { id: 'demo-student-3', phone: '+919333333333', name: 'Amit Patel', city: 'Kota', userType: 'student' as const, college: 'Allen Career Institute', course: 'IIT-JEE Prep' },
    ]
    const stmt = db.prepare(`INSERT OR IGNORE INTO users
      (id,phoneHash,maskedPhone,name,email,city,userType,college,course,isVerified,createdAt)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    const nowIso = new Date().toISOString()
    for (const u of demoUsers) {
      stmt.run(
        u.id,
        hashPhone(u.phone),
        maskPhone(u.phone),
        u.name,
        null,
        u.city,
        u.userType,
        u.college ?? null,
        u.course ?? null,
        1,
        nowIso,
      )
    }
    db.prepare("INSERT OR IGNORE INTO app_meta (key) VALUES ('demo-users-seeded')").run()
  }
  if (!db.prepare("SELECT key FROM app_meta WHERE key = 'seeded'").get()) {
    seed(db)
    db.prepare("INSERT OR IGNORE INTO app_meta (key) VALUES ('seeded')").run()
  }
  if (!db.prepare("SELECT key FROM app_meta WHERE key = 'roommates-seeded'").get()) {
    const samples: RoommateInput[] = [
      { name: 'Aditi', age: 22, bio: 'Student looking for a tidy shared flat.', state: 'Uttar Pradesh', city: 'Kanpur', area: 'Kalyanpur',
        minRent: 5000, maxRent: 9000, date: new Date().toISOString().slice(0, 10), gender: 'woman', preference: 'any',
        answers: { sleep: { value: 'night' }, cleanliness: { value: 4 }, social_mood: { value: 'chill' } } },
      { name: 'Kabir', age: 24, bio: 'Working professional searching for a flatmate.', state: 'Maharashtra', city: 'Pune', area: 'Kothrud',
        minRent: 7000, maxRent: 14000, date: new Date().toISOString().slice(0, 10), gender: 'man', preference: 'any',
        answers: { sleep: { value: 'normal' }, cleanliness: { value: 3 }, social_mood: { value: 'balanced' } } },
    ]
    samples.forEach((p, i) => insertRoommate(db, p, 'sample-person-' + i, true))
    db.prepare("INSERT OR IGNORE INTO app_meta (key) VALUES ('roommates-seeded')").run()
  }
  // Extra fictional profiles make the swipe feed useful in the default Kanpur search.
  if (!db.prepare("SELECT key FROM app_meta WHERE key = 'flatmate-deck-seeded'").get()) {
    const samples = [
      ['Meera', 'early', 'focused', 5], ['Rohan', 'night', 'nighttime_party', 3],
      ['Ishita', 'normal', 'chill', 4], ['Arjun', 'early', 'balanced', 4],
      ['Nisha', 'night', 'daytime_party', 3], ['Dev', 'normal', 'focused', 5],
      ['Sara', 'night', 'chill', 4], ['Kabir', 'normal', 'balanced', 3],
    ] as const
    samples.forEach(([name, sleep, social, cleanliness], i) => {
      const profile: RoommateInput = {
        name, age: 21 + i % 5, bio: 'Looking for a friendly flatmate near campus in Kalyanpur.',
        state: 'Uttar Pradesh', city: 'Kanpur', area: 'Kalyanpur',
        minRent: 5000 + (i % 3) * 500, maxRent: 9500 + (i % 3) * 500,
        date: new Date().toISOString().slice(0, 10), gender: i % 2 ? 'man' : 'woman', preference: 'any',
        answers: { sleep: { value: sleep }, cleanliness: { value: cleanliness },
          social_mood: { value: social }, food: { value: 'veg' }, noise: { value: 3 } },
      }
      insertRoommate(db, profile, 'sample-deck-' + i, true)
    })
    db.prepare("INSERT OR IGNORE INTO app_meta (key) VALUES ('flatmate-deck-seeded')").run()
  }
  if (!db.prepare("SELECT key FROM app_meta WHERE key = 'flat-listings-seeded'").get()) {
    const flats = [
      ['Uttar Pradesh', 'Kanpur', 'Kalyanpur', '/modern-flat-living-room.jpg', 8500],
      ['Uttar Pradesh', 'Lucknow', 'Gomti Nagar', '/flat-bedroom.jpg', 11000],
      ['Maharashtra', 'Pune', 'Kothrud', '/modern-furnished-apartment-living-room.jpg', 14000],
    ] as const
    flats.forEach(([state, city, area, photoUrl, rent], i) => insert(db, {
      state, city, area, photoUrl, rent, deposit: rent * 2, type: 'flat', furnishing: 'furnished',
      preference: 'any', availableFrom: new Date().toISOString().slice(0, 10),
      title: `Shared flat in ${area}`,
      description: 'Fictional sample flat with furnished bedrooms, a shared kitchen and living space.',
    }, 'sample-' + (101 + i), true))
    db.prepare("INSERT OR IGNORE INTO app_meta (key) VALUES ('flat-listings-seeded')").run()
  }
  globalDb.roomsetuDb = db
  return db
}
function insert(db: DatabaseSync, input: RoomInput, id: string, demo: boolean, ownerId?: string): Room {
  const room = { ...input, id, createdAt: new Date().toISOString(), demo }
  db.prepare(`INSERT OR IGNORE INTO rooms
    (id,title,description,state,city,area,rent,deposit,type,furnishing,preference,availableFrom,photoUrl,createdAt,demo,gender,answers,ownerId)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    room.id, room.title, room.description, room.state, room.city, room.area, room.rent,
    room.deposit, room.type, room.furnishing, room.preference, room.availableFrom,
    room.photoUrl, room.createdAt, demo ? 1 : 0, room.gender || 'other', JSON.stringify(room.answers || {}), ownerId ?? null,
  )
  return room
}
function seed(db: DatabaseSync) {
  const places = [
    ['Uttar Pradesh','Kanpur','Kalyanpur'], ['Uttar Pradesh','Lucknow','Gomti Nagar'],
    ['Delhi','Delhi','Lajpat Nagar'], ['Maharashtra','Mumbai','Andheri'],
    ['Karnataka','Bengaluru','Indiranagar'], ['Telangana','Hyderabad','Madhapur'],
    ['Tamil Nadu','Chennai','Anna Nagar'], ['West Bengal','Kolkata','Salt Lake'],
    ['Maharashtra','Pune','Kothrud'], ['Gujarat','Ahmedabad','Navrangpura'],
    ['Rajasthan','Jaipur','Malviya Nagar'], ['Haryana','Gurugram','Sector 56'],
    ['Uttar Pradesh','Noida','Sector 62'], ['Bihar','Patna','Boring Road'],
    ['Madhya Pradesh','Indore','Vijay Nagar'], ['Kerala','Kochi','Edappally'],
    ['Assam','Guwahati','Guwahati'], ['Odisha','Bhubaneswar','Patia'],
    ['Punjab','Amritsar','Ranjit Avenue'], ['Uttarakhand','Dehradun','Rajpur Road'],
  ]
  const photos = ['/student-room-interior-2.jpg', '/flat-bedroom.jpg', '/modern-flat-living-room.jpg']
  places.forEach(([state, city, area], i) => insert(db, {
    state: state as RoomInput['state'], city, area, title: `Furnished room in ${area}`,
    description: 'Fictional sample listing with a quiet study space and shared living facilities.',
    rent: 5000 + (i % 8) * 1500, deposit: 10000, type: i % 3 === 0 ? 'pg' : 'room',
    furnishing: 'furnished', preference: 'any', availableFrom: new Date().toISOString().slice(0, 10),
    photoUrl: photos[i % photos.length],
  }, `sample-${i + 1}`, true))
}
function asRoom(row: Record<string, unknown>): Room {
  const sample = Number(String(row.id).replace('sample-', ''))
  const answers: Answers = JSON.parse(String(row.answers || '{}'))
  if (row.demo && !Object.keys(answers).length) {
    Object.assign(answers, {
      sleep: { value: sample % 2 ? 'night' : 'normal' },
      cleanliness: { value: 3 + sample % 3 },
      food: { value: 'veg' }, guests: { value: 'rarely' },
      social_mood: { value: sample % 2 ? 'chill' : 'balanced' }, noise: { value: 3 },
    })
  }
  return { ...row, gender: row.demo ? (sample % 2 ? 'woman' : 'man') : row.gender, answers, demo: Boolean(row.demo) } as Room
}
export function listRooms(filters: {
  state?: string; city?: string; area?: string; type?: Room['type']; maxRent?: number; limit?: number; offset?: number
} = {}): Room[] {
  const where: string[] = [], values: (string | number)[] = []
  for (const key of ['state', 'city', 'area'] as const) {
    if (filters[key]) { where.push(`lower(${key}) = lower(?)`); values.push(filters[key]!) }
  }
  if (filters.type) { where.push('type = ?'); values.push(filters.type) }
  if (filters.maxRent !== undefined) { where.push('rent <= ?'); values.push(filters.maxRent) }
  const sql = 'SELECT * FROM rooms' + (where.length ? ' WHERE ' + where.join(' AND ') : '') +
    ' ORDER BY demo ASC, createdAt DESC, id DESC LIMIT ? OFFSET ?'
  values.push(Math.max(1, Math.min(5000, filters.limit ?? 100)), Math.max(0, filters.offset ?? 0))
  return database().prepare(sql).all(...values).map(asRoom)
}
export function getRoom(id: string): Room | undefined {
  const row = database().prepare('SELECT * FROM rooms WHERE id = ?').get(id)
  return row ? asRoom(row) : undefined
}
export function createRoom(input: RoomInput, ownerId?: string): Room {
  return insert(database(), input, randomUUID(), false, ownerId)
}
export function flagRoom(id: string, reason: string): boolean {
  if (!getRoom(id)) return false
  database().prepare('INSERT INTO room_flags (id,roomId,reason,createdAt) VALUES (?,?,?,?)')
    .run(randomUUID(), id, reason, new Date().toISOString())
  return true
}
function insertRoommate(db: DatabaseSync, input: RoommateInput, id: string, demo: boolean): Roommate {
  const person = { ...input, id, demo, createdAt: new Date().toISOString() }
  db.prepare(`INSERT OR IGNORE INTO roommates
    (id,name,age,bio,state,city,area,minRent,maxRent,date,gender,preference,answers,createdAt,demo)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, input.name, input.age, input.bio, input.state, input.city, input.area, input.minRent, input.maxRent,
    input.date, input.gender, input.preference, JSON.stringify(input.answers), person.createdAt, demo ? 1 : 0,
  )
  return person
}
export function createRoommate(input: RoommateInput) {
  return insertRoommate(database(), input, randomUUID(), false)
}
export function listRoommates(state?: string, city?: string): Roommate[] {
  const rows = database().prepare(`SELECT * FROM roommates
    WHERE (? = '' OR lower(state) = lower(?)) AND (? = '' OR lower(city) = lower(?))
    ORDER BY demo ASC, createdAt DESC LIMIT 5000`).all(state || '', state || '', city || '', city || '')
  return rows.map(row => ({ ...row, answers: JSON.parse(String(row.answers)), demo: Boolean(row.demo) }) as Roommate)
}

function asServerUser(row: Record<string, unknown>): ServerUser {
  return {
    id: String(row.id),
    phoneHash: String(row.phoneHash),
    maskedPhone: String(row.maskedPhone),
    name: String(row.name),
    email: row.email ? String(row.email) : undefined,
    city: String(row.city),
    userType: row.userType === 'landlord' ? 'landlord' : 'student',
    college: row.college ? String(row.college) : undefined,
    course: row.course ? String(row.course) : undefined,
    isVerified: Boolean(row.isVerified),
    createdAt: String(row.createdAt),
  }
}

export function getUserByPhoneHash(phoneHash: string): ServerUser | undefined {
  const row = database().prepare('SELECT * FROM users WHERE phoneHash = ?').get(phoneHash) as Record<string, unknown> | undefined
  return row ? asServerUser(row) : undefined
}

export function getUserById(id: string): ServerUser | undefined {
  const row = database().prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined
  return row ? asServerUser(row) : undefined
}

export function createServerUser(input: {
  phoneHash: string
  maskedPhone: string
  name: string
  email?: string
  city: string
  userType: 'student' | 'landlord'
  college?: string
  course?: string
}): ServerUser {
  const id = `usr_${input.phoneHash.slice(0, 16)}`
  const createdAt = new Date().toISOString()
  database().prepare(`INSERT OR IGNORE INTO users
    (id,phoneHash,maskedPhone,name,email,city,userType,college,course,isVerified,createdAt)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
    id,
    input.phoneHash,
    input.maskedPhone,
    input.name.trim().slice(0, 80),
    input.email?.trim() || null,
    input.city.trim().slice(0, 80),
    input.userType,
    input.college?.trim() || null,
    input.course?.trim() || null,
    1,
    createdAt,
  )
  return getUserByPhoneHash(input.phoneHash)!
}
