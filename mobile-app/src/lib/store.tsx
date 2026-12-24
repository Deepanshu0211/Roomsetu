import AsyncStorage from '@react-native-async-storage/async-storage'
import React, { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { emptyProfile, type Profile } from './demo'
import { clearApiSessionToken, setApiSessionToken } from './india-api'

const STORAGE_KEY = 'roomsetu-demo-v2'
const LEGACY_STORAGE_KEY = 'roomsetu-demo-v1'
const STORAGE_VERSION = 2
const DEMO_DATA_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
export const SESSION_DEFAULT_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
export const SESSION_REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
export const SESSION_WARNING_WINDOW_MS = 5 * 60 * 1000 // 5 minutes

type Message = { text: string; mine: boolean; time: string }
type State = {
  profile: Profile
  quizStep: number
  complete: boolean
  swipes: { id: string; decision: 'like' | 'pass' }[]
  blocked: string[]
  reports: { id: string; reason: string }[]
  /** Messages stay in memory only and are never persisted to AsyncStorage. */
  messages: Record<string, Message[]>
  tipsSeen: boolean
}

type PersistedEnvelope = {
  version: number
  savedAt: number
  expiresAt: number
  sessionExpiresAt: number | null
  rememberMe: boolean
  state: Omit<State, 'messages'>
}

const initial = (): State => ({
  profile: emptyProfile(),
  quizStep: 0,
  complete: false,
  swipes: [],
  blocked: [],
  reports: [],
  messages: {},
  tipsSeen: false,
})

function sanitizeProfile(profile: Profile): Profile {
  // Never persist phone numbers or accidental PII fields.
  const clean = { ...profile } as Profile & { phone?: string }
  delete clean.phone
  return clean
}

type Store = {
  state: State
  ready: boolean
  sessionExpiresAt: number | null
  rememberMe: boolean
  isSessionExpired: boolean
  sessionWarning: boolean
  startSession: (options?: { token?: string; expiresAt?: number; rememberMe?: boolean }) => void
  refreshSession: (expiresAt?: number) => void
  logout: () => void
  update: (fn: (s: State) => State) => void
  profile: (patch: Partial<Profile>) => void
  reset: () => void
}

const Context = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial)
  const [ready, setReady] = useState(false)
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null)
  const [rememberMe, setRememberMe] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const clearPersistedState = useCallback(() => {
    clearApiSessionToken()
    setSessionExpiresAt(null)
    setRememberMe(false)
    setState(initial())
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {})
    AsyncStorage.removeItem(LEGACY_STORAGE_KEY).catch(() => {})
  }, [])

  useEffect(() => {
    // Always remove legacy unversioned storage that may contain plaintext PII or messages.
    AsyncStorage.removeItem(LEGACY_STORAGE_KEY).catch(() => {})
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (!raw) return
        const parsed = JSON.parse(raw) as Partial<PersistedEnvelope>
        const currentTime = Date.now()
        if (
          parsed.version !== STORAGE_VERSION ||
          typeof parsed.expiresAt !== 'number' ||
          currentTime > parsed.expiresAt ||
          !parsed.state
        ) {
          AsyncStorage.removeItem(STORAGE_KEY).catch(() => {})
          return
        }
        if (typeof parsed.sessionExpiresAt === 'number' && currentTime > parsed.sessionExpiresAt) {
          AsyncStorage.removeItem(STORAGE_KEY).catch(() => {})
          return
        }
        setState({
          ...initial(),
          ...parsed.state,
          profile: sanitizeProfile(parsed.state.profile || emptyProfile()),
          messages: {}, // Never rehydrate message content from disk.
        })
        setSessionExpiresAt(parsed.sessionExpiresAt ?? null)
        setRememberMe(Boolean(parsed.rememberMe))
      })
      .catch(() => {
        AsyncStorage.removeItem(STORAGE_KEY).catch(() => {})
      })
      .finally(() => setReady(true))
  }, [])

  useEffect(() => {
    if (!ready) return
    const currentTime = Date.now()
    const ttl = rememberMe ? SESSION_REMEMBER_TTL_MS : DEMO_DATA_TTL_MS
    const { messages: _omitMessages, ...persistable } = state
    void _omitMessages
    const envelope: PersistedEnvelope = {
      version: STORAGE_VERSION,
      savedAt: currentTime,
      expiresAt: currentTime + ttl,
      sessionExpiresAt,
      rememberMe,
      state: {
        ...persistable,
        profile: sanitizeProfile(persistable.profile),
      },
    }
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(envelope)).catch(() => {})
  }, [state, ready, sessionExpiresAt, rememberMe])

  useEffect(() => {
    if (!sessionExpiresAt) return
    const interval = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t > sessionExpiresAt) {
        clearPersistedState()
      }
    }, 15_000)
    return () => clearInterval(interval)
  }, [sessionExpiresAt, clearPersistedState])

  const startSession = useCallback(
    (options?: { token?: string; expiresAt?: number; rememberMe?: boolean }) => {
      const shouldRemember = Boolean(options?.rememberMe)
      const expiresAt =
        options?.expiresAt ?? Date.now() + (shouldRemember ? SESSION_REMEMBER_TTL_MS : SESSION_DEFAULT_TTL_MS)
      if (options?.token) setApiSessionToken(options.token)
      setRememberMe(shouldRemember)
      setSessionExpiresAt(expiresAt)
      setNow(Date.now())
    },
    [],
  )

  const refreshSession = useCallback(
    (expiresAt?: number) => {
      const nextExpiry =
        expiresAt ?? Date.now() + (rememberMe ? SESSION_REMEMBER_TTL_MS : SESSION_DEFAULT_TTL_MS)
      setSessionExpiresAt(nextExpiry)
      setNow(Date.now())
    },
    [rememberMe],
  )

  const isSessionExpired = sessionExpiresAt !== null && now > sessionExpiresAt
  const sessionWarning =
    sessionExpiresAt !== null &&
    sessionExpiresAt - now > 0 &&
    sessionExpiresAt - now <= SESSION_WARNING_WINDOW_MS

  const store: Store = {
    state,
    ready,
    sessionExpiresAt,
    rememberMe,
    isSessionExpired,
    sessionWarning,
    startSession,
    refreshSession,
    logout: clearPersistedState,
    update: setState,
    profile: patch => setState(s => ({ ...s, profile: sanitizeProfile({ ...s.profile, ...patch }) })),
    reset: clearPersistedState,
  }
  return <Context.Provider value={store}>{children}</Context.Provider>
}

export function useStore() {
  const store = useContext(Context)
  if (!store) throw new Error('StoreProvider is required')
  return store
}
