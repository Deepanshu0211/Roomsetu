import { useState } from 'react'
import { Alert, Image } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { Button, Choice, Field, Heading, Label, Muted, Screen } from '../components/ui'
import { useStore } from '../lib/store'
import type { Gender, Preference } from '../../../../lib/matching/types'

export default function ProfileScreen() {
  const { state, profile } = useStore()
  const p = state.profile
  const { edit } = useLocalSearchParams<{ edit?: string }>()
  const [age, setAge] = useState(String(p.age))
  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 })
    if (!result.canceled) profile({ photo: result.assets[0].uri })
  }
  function next() {
    const n = Number(age)
    if (!p.name.trim() || !Number.isInteger(n) || n < 18 || n > 100) {
      Alert.alert('Check your profile', 'Enter a name and an age between 18 and 100.')
      return
    }
    profile({ age: n })
    if (edit) router.replace('/settings')
    else router.push('/quiz')
  }
  return <Screen back title="Your profile">
    <Heading>Tell us about yourself</Heading>
    <Muted>Use fictional details in this local preview.</Muted>
    <Label>Name</Label><Field value={p.name} onChangeText={name => profile({ name })} placeholder="Your first name" />
    <Label>Age</Label><Field value={age} onChangeText={setAge} keyboardType="number-pad" />
    <Label>Gender</Label>
    {(['woman', 'man', 'non_binary', 'other'] as Gender[]).map(g => <Choice key={g} label={g.replace('_', ' ')}
      selected={p.gender === g} onPress={() => profile({ gender: g })} />)}
    <Label>Roommate preference</Label>
    {(['any', 'women', 'men', 'non_binary'] as Preference[]).map(g => <Choice key={g} label={g.replace('_', ' ')}
      selected={p.genderPreference === g} onPress={() => profile({ genderPreference: g })} />)}
    <Label>Occupation or college</Label><Field value={p.occupation} onChangeText={occupation => profile({ occupation })} placeholder="College or work" />
    <Label>Short bio</Label><Field value={p.bio} onChangeText={bio => profile({ bio })} multiline maxLength={250} placeholder="What should a roommate know?" />
    {p.photo && <Image source={{ uri: p.photo }} style={{ width: 90, height: 90, borderRadius: 16 }} />}
    <Button secondary label="Choose profile photo" onPress={pickPhoto} />
    <Button label="Save and continue" onPress={next} />
  </Screen>
}
