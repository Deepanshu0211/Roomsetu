import { router } from 'expo-router'
import { Image, Text, View } from 'react-native'
import { Button, colors, Heading, Muted, Screen } from '../components/ui'
import { useStore } from '../lib/store'

export default function Welcome() {
  const { state, ready } = useStore()
  return <Screen>
    <View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: colors.soft }}>
      <Image source={{ uri: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000' }}
        style={{ width: '100%', height: 240 }} resizeMode="cover" />
      <Text style={{ padding: 12, color: colors.ink, fontWeight: '700' }}>A warmer way to find your place</Text>
    </View>
    <Heading>Find a room. Find your people.</Heading>
    <Muted>Discover rooms and roommates in Kanpur who fit your budget and everyday vibe.</Muted>
    <Button disabled={!ready} label={state.complete ? 'Continue to discovery' : 'Get started'} onPress={() => router.push(state.complete ? '/discover' : '/sign-in')} />
    <Button secondary label="Browse live listings across India" onPress={() => router.push('/india')} />
    <Muted>Made for students and young professionals.</Muted>
  </Screen>
}
