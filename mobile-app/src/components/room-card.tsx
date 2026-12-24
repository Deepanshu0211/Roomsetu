import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import type { Room } from '../../../shared/india/types'
import { isValidImageUrl } from '../../../shared/security/url'
import { roomPhoto } from '../lib/india-api'
import { Chip, Muted, s } from './ui'

export const roomFallback = require('../../assets/room-fallback.jpg')

// Shared by the home feed and browse screen, following the web listing card.
export function RoomCard({ room, onPress }: { room: Room; onPress: () => void }) {
  const [failed, setFailed] = useState(false)
  const validPhoto = isValidImageUrl(room.photoUrl, { allowRelative: true, allowHttp: __DEV__ })
  return <Pressable accessibilityRole="button" accessibilityLabel={`View ${room.title}`} onPress={onPress}
    style={({ pressed }) => [s.roomCard, pressed && { opacity: 0.85 }]}>
    <View>
      <Image source={failed || !validPhoto ? roomFallback : { uri: roomPhoto(room.photoUrl) }} onError={() => setFailed(true)}
        style={s.roomImage} resizeMode="cover" />
      <View style={s.cardBadges}>
        <View style={s.typeBadge}><Text style={s.badgeText}>{room.type.toUpperCase()}</Text></View>
        {room.demo && <View style={s.lightBadge}><Text style={s.badgeText}>Sample</Text></View>}
      </View>
      <View style={s.priceBadge}><Text style={s.priceText}>₹{room.rent.toLocaleString('en-IN')}</Text>
        <Text style={s.muted}> /mo</Text></View>
    </View>
    <View style={{ padding: 16, gap: 9 }}>
      <Text style={s.cardTitle}>{room.title}</Text>
      <Muted>⌖  {room.area}, {room.city}</Muted>
      <View style={s.wrapRow}><Chip>{room.furnishing.replace('_', ' ')}</Chip><Chip>Available {room.availableFrom}</Chip></View>
      <Text style={s.cardLink}>View details ›</Text>
    </View>
  </Pressable>
}
