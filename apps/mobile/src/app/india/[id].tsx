import { useEffect, useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { Image } from 'react-native'
import { Heading, Muted, Screen } from '../../components/ui'
import { apiBase, roomPhoto } from '../../lib/india-api'
import type { Room } from '../../../../../lib/india/types'

export default function IndiaDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [room, setRoom] = useState<Room>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    fetch(apiBase + '/api/rooms/' + encodeURIComponent(id), { signal: controller.signal })
      .then(async res => { if (!res.ok) throw new Error(); setRoom((await res.json()).room) })
      .catch(e => { if (e.name !== 'AbortError') setError('Listing could not be loaded.') })
    return () => controller.abort()
  }, [id])
  return <Screen back title="Room details">
    {error ? <Muted>{error}</Muted> : !room ? <Muted>Loading…</Muted> : <>
      <Image source={{ uri: roomPhoto(room.photoUrl) }} style={{ width: '100%', height: 220, borderRadius: 20 }} />
      <Heading>{room.title}</Heading>
      <Muted>{room.area}, {room.city}, {room.state}</Muted>
      <Muted>₹{room.rent.toLocaleString('en-IN')} / month · Deposit ₹{room.deposit.toLocaleString('en-IN')}</Muted>
      <Muted>{room.furnishing.replace('_', ' ')} · Available {room.availableFrom}</Muted>
      <Muted>{room.description}</Muted>
    </>}
  </Screen>
}
