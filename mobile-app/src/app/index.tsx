import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { Text, View } from 'react-native'
import { Button, colors, Heading, Muted, Screen, s } from '../components/ui'
import { RoomCard } from '../components/room-card'
import { fetchRooms } from '../lib/india-api'
import { useStore } from '../lib/store'
import type { Room } from '../../../shared/india/types'

export default function Welcome() {
  const { state, ready } = useStore()
  const [rooms, setRooms] = useState<Room[]>([])
  const [status, setStatus] = useState('Loading featured rooms…')
  const load = useCallback(async () => {
    setStatus('Loading featured rooms…')
    try {
      const data = await fetchRooms(new URLSearchParams())
      setRooms(data.slice(0, 3))
      setStatus(data.length ? '' : 'No rooms available yet.')
    } catch {
      setRooms([])
      setStatus('Start the Roomsetu web server to load listings.')
    }
  }, [])
  useFocusEffect(useCallback(() => { void load() }, [load]))
  return <Screen>
    <View style={{ backgroundColor: colors.soft, borderRadius: 28, padding: 22, gap: 14, overflow: 'hidden' }}>
      <View style={{ alignSelf: 'flex-start', backgroundColor: colors.paper, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 }}>
        <Text style={s.eyebrow}>●  ACROSS INDIA</Text>
      </View>
      <Text style={{ fontSize: 42, lineHeight: 46, fontWeight: '900', letterSpacing: -2, color: colors.ink }}>
        Find your <Text style={{ color: colors.accentText }}>perfect room</Text> in minutes
      </Text>
      <Muted>Discover rooms, flats and PGs in cities across India.</Muted>
      <Button label="Browse Rooms" onPress={() => router.push('/india')} />
      <Button secondary label="List Your Property" onPress={() => router.push('/india/new')} />
      <View style={s.wrapRow}>
        {[['36', 'States & UTs'], ['₹', 'Monthly rents'], ['India', 'Search']].map(([value, label]) =>
          <View key={label} style={{ flex: 1, minWidth: 80 }}>
            <Text style={{ fontSize: 24, fontWeight: '900', color: colors.ink }}>{value}</Text>
            <Text style={s.muted}>{label}</Text>
          </View>)}
      </View>
    </View>
    <View style={{ gap: 10 }}>
      <Text style={s.eyebrow}>FEATURED</Text>
      <Heading>Explore rooms across India</Heading>
      <Muted>Discover rooms, flats and PGs from across the country.</Muted>
      {!!status && <Muted>{status}</Muted>}
      {!!status && <Button secondary label="Refresh listings" onPress={() => void load()} />}
      {rooms.map(room => <RoomCard key={room.id} room={room}
        onPress={() => router.push({ pathname: '/india/[id]', params: { id: room.id } })} />)}
      <Button secondary label="View all rooms" onPress={() => router.push('/india')} />
    </View>
    <View style={{ gap: 10 }}>
      <Heading>Find your people</Heading>
      <Button label="Match by vibe" onPress={() => router.push('/india/match')} />
      <Button secondary label="Find a flatmate" onPress={() => router.push('/india/roommates')} />
      <Button secondary label={state.complete ? 'Continue to discovery' : 'Set up demo profile'} disabled={!ready}
        onPress={() => router.push(state.complete ? '/discover' : '/sign-in')} />
    </View>
  </Screen>
}
