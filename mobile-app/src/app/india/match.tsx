import { useEffect, useRef, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Image, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Button, Chip, Choice, Field, Heading, Label, Muted, Screen, s } from '../../components/ui'
import { fetchMatches, roomPhoto, type MatchRequest, type MatchResult } from '../../lib/india-api'
import { indianStates } from '../../../../shared/india/locations'
import { vibeQuestions } from '../../../../shared/india/quiz'

const MATCH_STORAGE_KEY = 'roomsetu-india-match-v2'
const LEGACY_MATCH_STORAGE_KEY = 'roomsetu-india-match'
const MATCH_STORAGE_VERSION = 2
const MATCH_TTL_MS = 24 * 60 * 60 * 1000

const initial = (): MatchRequest => ({
  state: 'Uttar Pradesh', city: 'Kanpur', area: '', minRent: 3000, maxRent: 12000,
  date: new Date().toISOString().slice(0, 10), gender: 'other', preference: 'any', answers: {},
})
export default function IndiaMatch() {
  const [search, setSearch] = useState<MatchRequest>(initial)
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState(-1)
  const [selecting, setSelecting] = useState(false)
  const [results, setResults] = useState<MatchResult[]>([])
  const [index, setIndex] = useState(0)
  const [saved, setSaved] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const [showSaved, setShowSaved] = useState(false)
  const touch = useRef<number | null>(null)
  useEffect(() => {
    AsyncStorage.removeItem(LEGACY_MATCH_STORAGE_KEY).catch(() => {})
    AsyncStorage.getItem(MATCH_STORAGE_KEY).then(raw => {
      if (!raw) return
      const data = JSON.parse(raw)
      if (data.version !== MATCH_STORAGE_VERSION || typeof data.expiresAt !== 'number' || Date.now() > data.expiresAt) {
        AsyncStorage.removeItem(MATCH_STORAGE_KEY).catch(() => {})
        return
      }
      if (data.search) setSearch(data.search)
      if (Array.isArray(data.saved)) setSaved(data.saved)
    }).catch(() => {}).finally(() => setReady(true))
  }, [])
  useEffect(() => {
    if (!ready) return
    const payload = { version: MATCH_STORAGE_VERSION, expiresAt: Date.now() + MATCH_TTL_MS, search, saved }
    AsyncStorage.setItem(MATCH_STORAGE_KEY, JSON.stringify(payload)).catch(() => {})
  }, [search, saved, ready])
  function set<K extends keyof MatchRequest>(key: K, value: MatchRequest[K]) {
    setSearch(s => ({ ...s, [key]: value }))
  }
  async function run(value = search) {
    setStatus('Finding matches…')
    try {
      setResults(await fetchMatches(value)); setIndex(0); setStep(vibeQuestions.length); setStatus(''); setShowSaved(false)
    } catch { setStatus('Check your preferences and server connection.') }
  }
  const q = vibeQuestions[step], visible = showSaved ? results.filter(r => saved.includes(r.room.id)) : results
  const current = visible[index]
  function decide(like: boolean) {
    if (!current || showSaved) return
    if (like) setSaved(v => [...new Set([...v, current.room.id])])
    setIndex(i => i + 1)
  }
  function choose(value: string | number | undefined, dealbreaker = false) {
    if (!q) return
    const answers = { ...search.answers }
    if (value === undefined) delete answers[q.key]
    else answers[q.key] = { value, dealbreaker }
    set('answers', answers)
  }
  function next(skip = false) {
    if (skip) choose(undefined)
    if (step === vibeQuestions.length - 1) {
      const answers = { ...search.answers }
      if (skip) delete answers[vibeQuestions[step].key]
      void run({ ...search, answers })
    } else setStep(step + 1)
  }
  return <Screen back title="Find vibe matches">
    <Heading>Find your vibe</Heading>
    {!ready ? <Muted>Loading preferences…</Muted> : step < 0 ? <>
      <Label>State or UT</Label><Button secondary label={search.state} onPress={() => setSelecting(!selecting)} />
      {selecting && indianStates.map(v => <Button key={v} secondary label={v} onPress={() => { set('state', v); setSelecting(false) }} />)}
      <Label>City</Label><Field value={search.city} onChangeText={v => set('city', v)} />
      <Label>Area (optional)</Label><Field value={search.area} onChangeText={v => set('area', v)} />
      <Label>Minimum rent (INR)</Label><Field keyboardType="number-pad" value={String(search.minRent)} onChangeText={v => set('minRent', Number(v) || 0)} />
      <Label>Maximum rent (INR)</Label><Field keyboardType="number-pad" value={String(search.maxRent)} onChangeText={v => set('maxRent', Number(v) || 0)} />
      <Label>Move-in date (YYYY-MM-DD)</Label><Field value={search.date} onChangeText={v => set('date', v)} />
      <Label>Your gender</Label>{(['other', 'woman', 'man', 'non_binary'] as const).map(v =>
        <Choice key={v} label={v.replace('_', ' ')} selected={search.gender === v} onPress={() => set('gender', v)} />)}
      <Label>Host preference</Label>{(['any', 'women', 'men', 'non_binary'] as const).map(v =>
        <Choice key={v} label={v.replace('_', ' ')} selected={search.preference === v} onPress={() => set('preference', v)} />)}
      <Button label="Start vibe quiz" onPress={() => setStep(0)} />
    </> : q ? <>
      <Muted>Question {step + 1} of {vibeQuestions.length}</Muted>
      <View style={s.track}><View style={[s.fill, { width: `${(step + 1) / vibeQuestions.length * 100}%` }]} /></View>
      <Label>{q.title}</Label>
      {q.options.map(([v, label]) => <Choice key={v} label={label} selected={search.answers[q.key]?.value === v}
        onPress={() => choose(v, search.answers[q.key]?.dealbreaker)} />)}
      <Button secondary label={search.answers[q.key]?.dealbreaker ? 'Dealbreaker ✓' : 'Mark as dealbreaker'}
        disabled={!search.answers[q.key]} onPress={() => {
          const a = search.answers[q.key]; if (a && (typeof a.value === 'string' || typeof a.value === 'number')) choose(a.value, !a.dealbreaker)
        }} />
      <Button label="Continue" onPress={() => next()} />
      <Button secondary label="Skip" onPress={() => next(true)} />
      <Button secondary label="Back" onPress={() => setStep(step - 1)} />
    </> : <>
      {current ? <View style={{ gap: 10 }}
        onTouchStart={e => { touch.current = e.nativeEvent.pageX }}
        onTouchEnd={e => {
          if (touch.current !== null) {
            const dx = e.nativeEvent.pageX - touch.current
            if (Math.abs(dx) > 75) decide(dx > 0)
          }
          touch.current = null
        }}>
        <View style={s.roomCard}>
          <View>
            <Image source={{ uri: roomPhoto(current.room.photoUrl) }} style={s.roomImage} resizeMode="cover" />
            <View style={s.cardBadges}><View style={s.typeBadge}>
              <Text style={s.badgeText}>{current.result.score === null ? 'No shared vibe answers' : current.result.score + '% match'}</Text>
            </View></View>
            <View style={s.priceBadge}><Text style={s.priceText}>₹{current.room.rent.toLocaleString('en-IN')}</Text>
              <Text style={s.muted}> /mo</Text></View>
          </View>
          <View style={{ padding: 16, gap: 10 }}>
            <Text style={s.cardTitle}>{current.room.title}</Text>
            <Muted>⌖  {current.room.area}, {current.room.city}</Muted>
            <View style={s.wrapRow}>{current.result.reasons.map(r => <Chip key={r}>{r}</Chip>)}</View>
            {current.result.headsUp && <Muted>Heads-up · {current.result.headsUp}</Muted>}
          </View>
        </View>
        <Button secondary label="View listing" onPress={() => router.push({ pathname: '/india/[id]', params: { id: current.room.id } })} />
        {!showSaved && <>
          <Button label="Save room" onPress={() => decide(true)} />
          <Button secondary label="Pass" onPress={() => decide(false)} />
        </>}
      </View> : <Muted>{showSaved ? 'No saved rooms in this search.' : 'No more matching rooms.'}</Muted>}
      <Button secondary label={showSaved ? 'Show feed' : 'Show saved rooms'} onPress={() => { setShowSaved(!showSaved); setIndex(0) }} />
      <Button secondary label="Previous card" disabled={index === 0} onPress={() => setIndex(index - 1)} />
      <Button secondary label="Edit preferences" onPress={() => setStep(-1)} />
      {!!saved.length && <Muted>{saved.length} room(s) saved on this device.</Muted>}
    </>}
    {!!status && <Muted>{status}</Muted>}
  </Screen>
}
