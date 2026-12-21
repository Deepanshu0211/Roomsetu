import { useCallback, useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { Button, colors, Field, Heading, Label, Muted, Screen, s } from '../../components/ui'
import { fetchRooms, roomPhoto } from '../../lib/india-api'
import { indianStates } from '../../../../../lib/india/locations'
import type { Room } from '../../../../../lib/india/types'

export default function IndiaRooms() {
  const [state, setState] = useState('')
  const [city, setCity] = useState('')
  const [filters, setFilters] = useState({ state: '', city: '' })
  const [selecting, setSelecting] = useState(false)
  const [rooms, setRooms] = useState<Room[]>([])
  const [status, setStatus] = useState('Loading rooms…')
  const load = useCallback(async () => {
    setStatus('Loading rooms…')
    const query = new URLSearchParams()
    if (filters.state) query.set('state', filters.state)
    if (filters.city) query.set('city', filters.city)
    try {
      const data = await fetchRooms(query)
      setRooms(data); setStatus(data.length ? '' : 'No rooms found.')
    } catch { setRooms([]); setStatus('Could not connect. Check the server address and try again.') }
  }, [filters])
  // Refresh when returning from the listing form.
  useFocusEffect(useCallback(() => { void load() }, [load]))
  return <Screen back title="Roomsetu India">
    <Heading>Rooms across India</Heading>
    <Muted>Live listings from the connected Roomsetu server.</Muted>
    <Label>State or UT</Label>
    <Button secondary label={state || 'All states'} onPress={() => setSelecting(!selecting)} />
    {selecting && <View style={{ gap: 6 }}>
      {['', ...indianStates].map(v => <Pressable key={v} style={s.choice} onPress={() => { setState(v); setSelecting(false) }}>
        <Text style={s.choiceText}>{v || 'All states'}</Text>
      </Pressable>)}
    </View>}
    <Label>City</Label><Field value={city} onChangeText={setCity} placeholder="Any city" />
    <Button label="Search rooms" onPress={() => setFilters({ state, city: city.trim() })} />
    <Button secondary label="List a room" onPress={() => router.push('/india/new')} />
    <Button label="Find vibe matches" onPress={() => router.push('/india/match')} />
    <Button secondary label="Find a flatmate" onPress={() => router.push('/india/roommates')} />
    {!!status && <Muted>{status}</Muted>}
    {rooms.map(room => <View key={room.id} style={{ backgroundColor: colors.paper, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
      <Image source={{ uri: roomPhoto(room.photoUrl) }} style={{ width: '100%', height: 170 }} />
      <View style={{ padding: 16, gap: 6 }}>
        <Text style={s.choiceText}>{room.title}{room.demo ? ' · Sample' : ''}</Text>
        <Muted>{room.area}, {room.city}, {room.state}</Muted>
        <Text style={s.label}>₹{room.rent.toLocaleString('en-IN')} / month</Text>
        <Button secondary label="View details" onPress={() => router.push({ pathname: '/india/[id]', params: { id: room.id } })} />
      </View>
    </View>)}
  </Screen>
}
