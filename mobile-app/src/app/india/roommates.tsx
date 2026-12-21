import { useState } from 'react'
import { View } from 'react-native'
import { Button, Choice, Field, Heading, Label, Muted, Screen } from '../../components/ui'
import { FlatmateDeck } from '../../components/flatmate-deck'
import { roommateRequest, type RoommateResult } from '../../lib/india-api'
import { indianStates } from '../../../../shared/india/locations'
import { vibeQuestions } from '../../../../shared/india/quiz'
import type { RoommateInput } from '../../../../shared/india/types'

export default function Flatmates() {
  const [publish, setPublish] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [showVibe, setShowVibe] = useState(false)
  const [form, setForm] = useState<RoommateInput>({
    name: '', age: 21, bio: '', state: 'Uttar Pradesh', city: 'Kanpur', area: 'Kalyanpur',
    minRent: 5000, maxRent: 10000, date: new Date().toISOString().slice(0, 10),
    gender: 'other', preference: 'any', answers: {},
  })
  const [results, setResults] = useState<RoommateResult[] | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  function set<K extends keyof RoommateInput>(key: K, value: RoommateInput[K]) {
    setForm(f => ({ ...f, [key]: value }))
  }
  async function submit() {
    setBusy(true); setStatus('')
    try {
      const found = await roommateRequest(form, publish)
      if (publish) { setStatus('Public profile published.'); setPublish(false); setResults(null) }
      else setResults(found)
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Please try again.') }
    finally { setBusy(false) }
  }
  if (results && !publish) return <Screen back title="Find a flatmate">
    <FlatmateDeck entries={results} onEdit={() => setResults(null)} />
  </Screen>
  return <Screen back title="Find a flatmate">
    <Heading>Find a flat together</Heading>
    <Button secondary={publish} label="Search profiles" onPress={() => { setPublish(false); setStatus('') }} />
    <Button secondary={!publish} label="Publish profile" onPress={() => { setPublish(true); setStatus('') }} />
    {publish && <>
      <Muted>Your profile and answers are public. Use a nickname and omit contact details.</Muted>
      <Label>Name or nickname</Label><Field value={form.name} onChangeText={v => set('name', v)} />
      <Label>Age</Label><Field keyboardType="number-pad" value={String(form.age)} onChangeText={v => set('age', Number(v) || 0)} />
      <Label>Bio</Label><Field multiline value={form.bio} onChangeText={v => set('bio', v)} />
    </>}
    <Label>State or UT</Label><Button secondary label={form.state} onPress={() => setSelecting(!selecting)} />
    {selecting && indianStates.map(v => <Button secondary key={v} label={v} onPress={() => { set('state', v); setSelecting(false) }} />)}
    <Label>City</Label><Field value={form.city} onChangeText={v => set('city', v)} />
    <Label>Preferred area</Label><Field value={form.area} onChangeText={v => set('area', v)} />
    <Label>Minimum budget (INR)</Label><Field keyboardType="number-pad" value={String(form.minRent)} onChangeText={v => set('minRent', Number(v) || 0)} />
    <Label>Maximum budget (INR)</Label><Field keyboardType="number-pad" value={String(form.maxRent)} onChangeText={v => set('maxRent', Number(v) || 0)} />
    <Label>Move-in date</Label><Field value={form.date} onChangeText={v => set('date', v)} />
    <Label>Your gender</Label>{(['other','woman','man','non_binary'] as const).map(v =>
      <Choice key={v} label={v.replace('_', ' ')} selected={form.gender === v} onPress={() => set('gender', v)} />)}
    <Label>Flatmate preference</Label>{(['any','women','men','non_binary'] as const).map(v =>
      <Choice key={v} label={v.replace('_', ' ')} selected={form.preference === v} onPress={() => set('preference', v)} />)}
    <Muted>Add lifestyle answers to rank flatmates by your vibe.</Muted>
    <Button secondary label={showVibe ? 'Hide vibe answers' : 'Add vibe answers'} onPress={() => setShowVibe(!showVibe)} />
    {showVibe && vibeQuestions.map(q => <View key={q.key} style={{ gap: 5 }}>
      <Label>{q.title}</Label>
      <Button secondary label="Skip" onPress={() => { const a = { ...form.answers }; delete a[q.key]; set('answers', a) }} />
      {q.options.map(([value, label]) => <Choice key={value} label={label} selected={form.answers[q.key]?.value === value}
        onPress={() => set('answers', { ...form.answers, [q.key]: { value, dealbreaker: form.answers[q.key]?.dealbreaker } })} />)}
      {form.answers[q.key] && <Button secondary label={form.answers[q.key]?.dealbreaker ? 'Dealbreaker ✓' : 'Mark dealbreaker'}
        onPress={() => { const a = form.answers[q.key]; if (a) set('answers', { ...form.answers, [q.key]: { ...a, dealbreaker: !a.dealbreaker } }) }} />}
    </View>)}
    <Button disabled={busy} label={busy ? 'Please wait…' : publish ? 'Publish profile' : 'Find flatmates'} onPress={submit} />
    {!!status && <Muted>{status}</Muted>}
  </Screen>
}
