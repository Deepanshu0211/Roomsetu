import { useState } from 'react'
import { Alert, Image } from 'react-native'
import { router } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { Button, Choice, Field, Heading, Label, Muted, Range, Screen } from '../components/ui'
import { areas } from '../lib/demo'
import { useStore } from '../lib/store'

export default function Setup() {
  const { state, profile, update } = useStore()
  const p = state.profile, provider = p.role === 'host' || p.role === 'roommate_finder'
  const [date, setDate] = useState(p.date)
  async function photos() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 0.7 })
    if (!result.canceled) profile({ listingPhotos: result.assets.map(a => a.uri) })
  }
  function finish() {
    if (!p.areas.length || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))) {
      Alert.alert('Check setup', 'Choose an area and enter a valid date as YYYY-MM-DD.')
      return
    }
    update(s => ({ ...s, complete: true, profile: { ...s.profile, date,
      budget: provider ? [s.profile.budget[1], s.profile.budget[1]] : s.profile.budget } }))
    router.replace('/discover')
  }
  return <Screen back title={provider ? 'Room details' : 'Search preferences'}>
    <Heading>{provider ? 'Tell us about the vacancy' : 'Where would you like to live?'}</Heading>
    <Muted>{provider ? 'Add the room details your future flatmate needs.' : 'Set your areas, budget and move-in date.'}</Muted>
    <Label>{provider ? 'Area' : 'Preferred areas'}</Label>
    {areas.map(a => <Choice key={a} label={a} selected={p.areas.includes(a)}
      onPress={() => profile({ areas: provider ? [a] : p.areas.includes(a) ? p.areas.filter(x => x !== a) : [...p.areas, a] })} />)}
    <Label>{provider ? 'Monthly rent (INR)' : 'Monthly budget maximum (INR)'}</Label>
    <Range min={3000} max={30000} step={500} value={p.budget[1]}
      onChange={v => profile({ budget: provider ? [v, v] : [Math.min(p.budget[0], v), v] })} />
    {!provider && <>
      <Label>Monthly budget minimum (INR)</Label>
      <Range min={0} max={p.budget[1]} step={500} value={p.budget[0]} onChange={v => profile({ budget: [v, p.budget[1]] })} />
    </>}
    {provider && <>
      <Label>Deposit (INR)</Label>
      <Field keyboardType="number-pad" value={String(p.deposit)} onChangeText={v => profile({ deposit: Math.max(0, Number(v) || 0) })} />
      <Label>Furnishing</Label>
      {['Unfurnished', 'Semi-furnished', 'Furnished'].map(v => <Choice key={v} label={v} selected={p.furnishing === v} onPress={() => profile({ furnishing: v })} />)}
      {p.listingPhotos.map(uri => <Image key={uri} source={{ uri }} style={{ height: 120, borderRadius: 14 }} />)}
      <Button secondary label="Choose room photos" onPress={photos} />
    </>}
    <Label>{provider ? 'Available from' : 'Move-in date'} (YYYY-MM-DD)</Label>
    <Field value={date} onChangeText={setDate} placeholder="2027-01-15" autoCapitalize="none" />
    <Button label={state.complete ? 'Save details' : 'Explore matches'} onPress={finish} />
  </Screen>
}
