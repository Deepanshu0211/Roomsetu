import { useCallback, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { Button, colors, Field, Heading, Label, Muted, Screen, s } from '../../components/ui'
import { RoomCard } from '../../components/room-card'
import { fetchRooms } from '../../lib/india-api'
import { indianStates } from '../../../../shared/india/locations'
import type { Room } from '../../../../shared/india/types'

export default function IndiaRooms() {
  const [state, setState] = useState('')
  const [city, setCity] = useState('')
  const [area, setArea] = useState('')
  const [maxRent, setMaxRent] = useState('')
  const [filters, setFilters] = useState({ state: '', city: '', area: '', maxRent: '', type: '' })
  const [selecting, setSelecting] = useState(false)
  const [rooms, setRooms] = useState<Room[]>([])
  const [status, setStatus] = useState('Loading rooms…')
  const load = useCallback(async () => {
    setStatus('Loading rooms…')
    const query = new URLSearchParams()
    if (filters.state) query.set('state', filters.state)
    if (filters.city) query.set('city', filters.city)
    if (filters.area) query.set('area', filters.area)
    if (filters.maxRent) query.set('maxRent', filters.maxRent)
    if (filters.type) query.set('type', filters.type)
    try {
      const data = await fetchRooms(query)
      setRooms(data); setStatus(data.length ? '' : 'No rooms found.')
    } catch { setRooms([]); setStatus('Could not connect. Check the server address and try again.') }
  }, [filters])
  // Refresh when returning from the listing form.
  useFocusEffect(useCallback(() => { void load() }, [load]))
  return <Screen back title="Roomsetu India">
    <Text style={s.eyebrow}>●  ROOMSETU INDIA</Text>
    <Heading>Browse Rooms</Heading>
    <Muted>Explore rooms, flats and PGs across India.</Muted>
    <View style={s.wrapRow}>
      {[['', 'All'], ['room', 'Rooms'], ['flat', 'Flats'], ['pg', 'PGs'], ['hostel', 'Hostels']].map(([type, label]) =>
        <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: filters.type === type }}
          style={[s.choice, { minHeight: 44, padding: 10 }, filters.type === type && { backgroundColor: colors.sage }]}
          onPress={() => setFilters(f => ({ ...f, type }))}>
          <Text style={s.choiceText}>{label}</Text>
        </Pressable>)}
    </View>
    <Button label="List a room" onPress={() => router.push('/india/new')} />
    <View style={{ backgroundColor: colors.paper, borderRadius: 22, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 10 }}>
    <Text style={s.cardTitle}>Filters</Text>
    <Muted>Choose your location and budget.</Muted>
    <Label>State or UT</Label>
    <Button secondary label={state || 'All states'} onPress={() => setSelecting(!selecting)} />
    {selecting && <View style={{ gap: 6 }}>
      {['', ...indianStates].map(v => <Pressable key={v} style={s.choice} onPress={() => { setState(v); setSelecting(false) }}>
        <Text style={s.choiceText}>{v || 'All states'}</Text>
      </Pressable>)}
    </View>}
    <Label>City</Label><Field value={city} onChangeText={setCity} placeholder="Any city" />
    <Label>Area</Label><Field value={area} onChangeText={setArea} placeholder="Any area" />
    <Label>Max rent (₹)</Label><Field value={maxRent} onChangeText={setMaxRent} keyboardType="number-pad" placeholder="Any budget" />
    <Button label="Search rooms" onPress={() => setFilters(f => ({ ...f, state, city: city.trim(), area: area.trim(), maxRent }))} />
    <Button secondary label="Clear filters" onPress={() => {
      setState(''); setCity(''); setArea(''); setMaxRent(''); setSelecting(false)
      setFilters({ state: '', city: '', area: '', maxRent: '', type: '' })
    }} />
    </View>
    <Button secondary label="Find vibe matches" onPress={() => router.push('/india/match')} />
    <Button secondary label="Find a flatmate" onPress={() => router.push('/india/roommates')} />
    {!!status && <Muted>{status}</Muted>}
    {!status && <Muted>{rooms.length} results</Muted>}
    {rooms.map(room => <RoomCard key={room.id} room={room}
      onPress={() => router.push({ pathname: '/india/[id]', params: { id: room.id } })} />)}
  </Screen>
}
