import { useEffect, useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { Image, Text, View } from 'react-native'
import { Chip, Heading, Label, Muted, Screen, s } from '../../components/ui'
import { roomFallback } from '../../components/room-card'
import { apiBase, roomPhoto } from '../../lib/india-api'
import type { Room } from '../../../../shared/india/types'

export default function IndiaDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [listing, setListing] = useState<{ id: string; room?: Room; error?: string }>()
  const [failedImageId, setFailedImageId] = useState('')
  const room = listing?.id === id ? listing.room : undefined
  const error = listing?.id === id ? listing.error : undefined
  useEffect(() => {
    const controller = new AbortController()
    fetch(apiBase + '/api/rooms/' + encodeURIComponent(id), { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error()
        const data = await res.json()
        if (!controller.signal.aborted) setListing({ id, room: data.room })
      })
      .catch(e => { if (e.name !== 'AbortError') setListing({ id, error: 'Listing could not be loaded.' }) })
    return () => controller.abort()
  }, [id])
  return <Screen back title="Room details">
    {error ? <Muted>{error}</Muted> : !room ? <Muted>Loading…</Muted> : <>
      <Image source={failedImageId === id || !room.photoUrl ? roomFallback : { uri: roomPhoto(room.photoUrl) }}
        onError={() => setFailedImageId(id)} style={{ width: '100%', aspectRatio: 1.4, borderRadius: 20 }} resizeMode="cover" />
      <View style={s.wrapRow}><Chip>{room.type.toUpperCase()}</Chip>{room.demo && <Chip>Sample</Chip>}</View>
      <Heading>{room.title}</Heading>
      <Muted>⌖  {room.area}, {room.city}, {room.state}</Muted>
      <Text style={s.priceText}>₹{room.rent.toLocaleString('en-IN')} / month</Text>
      <View style={[s.roomCard, { padding: 16, gap: 14 }]}>
        <Heading>Room details</Heading>
        {[
          ['Deposit', '₹' + room.deposit.toLocaleString('en-IN')],
          ['Available from', room.availableFrom],
          ['Furnishing', room.furnishing.replace('_', ' ')],
          ['Preference', room.preference === 'any' ? 'Any' : room.preference],
        ].map(([label, value]) => <View key={label} style={[s.row, { justifyContent: 'space-between' }]}>
          <Muted>{label}</Muted><Label>{value}</Label>
        </View>)}
      </View>
      <Heading>About this listing</Heading>
      <Muted>{room.description}</Muted>
    </>}
  </Screen>
}
