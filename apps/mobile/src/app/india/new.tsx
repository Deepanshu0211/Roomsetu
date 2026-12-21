import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Button, Field, Heading, Label, Muted, Screen, s } from '../../components/ui'
import { publishRoom } from '../../lib/india-api'
import { indianStates } from '../../../../../lib/india/locations'
import type { RoomInput } from '../../../../../lib/india/types'
import { vibeQuestions } from '../../../../../lib/india/quiz'

export default function NewIndiaRoom() {
  const [form, setForm] = useState<RoomInput>({
    title: '', description: '', state: 'Uttar Pradesh', city: 'Kanpur', area: '', rent: 0, deposit: 0,
    type: 'room', furnishing: 'furnished', preference: 'any',
    availableFrom: new Date().toISOString().slice(0, 10), photoUrl: '',
    gender: 'other', answers: {},
  })
  const [selecting, setSelecting] = useState(false)
  const [showVibe, setShowVibe] = useState(false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  function set<K extends keyof RoomInput>(key: K, value: RoomInput[K]) {
    setForm(f => ({ ...f, [key]: value }))
  }
  async function save() {
    setBusy(true); setStatus('')
    try {
      const room = await publishRoom(form)
      router.replace({ pathname: '/india/[id]', params: { id: room.id } })
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Could not publish listing.') }
    finally { setBusy(false) }
  }
  return <Screen back title="List a room">
    <Heading>Publish a vacancy</Heading>
    <Muted>Listings are public. Leave out private contact details.</Muted>
    <Label>Title</Label><Field value={form.title} onChangeText={v => set('title', v)} placeholder="Furnished room near campus" />
    <Label>Description</Label><Field value={form.description} onChangeText={v => set('description', v)} multiline placeholder="Describe the room" />
    <Label>State or UT</Label><Button secondary label={form.state} onPress={() => setSelecting(!selecting)} />
    {selecting && <View style={{ gap: 6 }}>{indianStates.map(v => <Pressable key={v} style={s.choice}
      onPress={() => { set('state', v); setSelecting(false) }}><Text style={s.choiceText}>{v}</Text></Pressable>)}</View>}
    <Label>City</Label><Field value={form.city} onChangeText={v => set('city', v)} />
    <Label>Area</Label><Field value={form.area} onChangeText={v => set('area', v)} placeholder="Neighbourhood" />
    <Label>Monthly rent (INR)</Label><Field keyboardType="number-pad" value={form.rent ? String(form.rent) : ''} onChangeText={v => set('rent', Number(v) || 0)} />
    <Label>Deposit (INR)</Label><Field keyboardType="number-pad" value={String(form.deposit)} onChangeText={v => set('deposit', Number(v) || 0)} />
    <Label>Property type</Label>{(['room', 'flat', 'pg', 'hostel'] as const).map(v => <Button key={v} secondary={form.type !== v} label={v.toUpperCase()} onPress={() => set('type', v)} />)}
    <Label>Furnishing</Label>{(['unfurnished', 'semi_furnished', 'furnished'] as const).map(v => <Button key={v} secondary={form.furnishing !== v} label={v.replace('_', ' ')} onPress={() => set('furnishing', v)} />)}
    <Label>Roommate preference</Label>{(['any', 'women', 'men'] as const).map(v => <Button key={v} secondary={form.preference !== v} label={v} onPress={() => set('preference', v)} />)}
    <Label>Available from (YYYY-MM-DD)</Label><Field value={form.availableFrom} onChangeText={v => set('availableFrom', v)} />
    <Label>Photo URL (optional)</Label><Field value={form.photoUrl} onChangeText={v => set('photoUrl', v)} autoCapitalize="none" />
    <Label>Host gender (optional)</Label>{(['other', 'woman', 'man', 'non_binary'] as const).map(v =>
      <Button key={v} secondary={form.gender !== v} label={v.replace('_', ' ')} onPress={() => set('gender', v)} />)}
    <Button secondary label={showVibe ? 'Hide household vibe' : 'Add household vibe'} onPress={() => setShowVibe(!showVibe)} />
    {showVibe && <>
      <Muted>Answers and dealbreakers are public listing details.</Muted>
      {vibeQuestions.map(q => <View key={q.key} style={{ gap: 5 }}>
        <Label>{q.title}</Label>
        <Button secondary label="Skip" onPress={() => { const a = { ...form.answers }; delete a[q.key]; set('answers', a) }} />
        {q.options.map(([value, label]) => <Button key={value} secondary={form.answers?.[q.key]?.value !== value}
          label={label} onPress={() => set('answers', { ...form.answers, [q.key]: { value, dealbreaker: form.answers?.[q.key]?.dealbreaker } })} />)}
        {form.answers?.[q.key] && <Button secondary label={form.answers[q.key]?.dealbreaker ? 'Dealbreaker ✓' : 'Mark dealbreaker'}
          onPress={() => { const a = form.answers?.[q.key]; if (a) set('answers', { ...form.answers, [q.key]: { ...a, dealbreaker: !a.dealbreaker } }) }} />}
      </View>)}
    </>}
    {!!status && <Muted>{status}</Muted>}
    <Button disabled={busy} label={busy ? 'Publishing…' : 'Publish listing'} onPress={save} />
  </Screen>
}
