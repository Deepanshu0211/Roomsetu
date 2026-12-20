import AsyncStorage from '@react-native-async-storage/async-storage'
import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { emptyProfile, type Profile } from './demo'

type Message = { text: string; mine: boolean; time: string }
type State = {
  profile: Profile
  quizStep: number
  complete: boolean
  swipes: { id: string; decision: 'like' | 'pass' }[]
  blocked: string[]
  reports: { id: string; reason: string }[]
  messages: Record<string, Message[]>
  tipsSeen: boolean
}
const initial = (): State => ({
  profile: emptyProfile(), quizStep: 0, complete: false, swipes: [],
  blocked: [], reports: [], messages: {}, tipsSeen: false,
})
type Store = {
  state: State
  ready: boolean
  update: (fn: (s: State) => State) => void
  profile: (patch: Partial<Profile>) => void
  reset: () => void
}
const Context = createContext<Store | null>(null)
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    AsyncStorage.getItem('roomsetu-demo-v1').then(raw => {
      if (raw) setState(JSON.parse(raw))
    }).catch(() => {}).finally(() => setReady(true))
  }, [])
  useEffect(() => {
    if (ready) AsyncStorage.setItem('roomsetu-demo-v1', JSON.stringify(state)).catch(() => {})
  }, [state, ready])
  const store: Store = {
    state, ready, update: setState,
    profile: patch => setState(s => ({ ...s, profile: { ...s.profile, ...patch } })),
    reset: () => setState(initial()),
  }
  return <Context.Provider value={store}>{children}</Context.Provider>
}
export function useStore() {
  const store = useContext(Context)
  if (!store) throw new Error('StoreProvider is required')
  return store
}
