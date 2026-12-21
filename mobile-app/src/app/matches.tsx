import { router } from 'expo-router'
import { Image, Pressable, Text, View } from 'react-native'
import { Heading, Muted, Screen, s } from '../components/ui'
import { Navigation } from '../components/navigation'
import { candidates } from '../lib/demo'
import { useStore } from '../lib/store'

export default function Matches() {
  const { state } = useStore()
  const matches = candidates.filter(c => c.likedMe && !state.blocked.includes(c.id) &&
    state.swipes.some(sw => sw.id === c.id && sw.decision === 'like'))
  const pending = state.swipes.filter(sw => sw.decision === 'like' &&
    !candidates.find(c => c.id === sw.id)?.likedMe && !state.blocked.includes(sw.id)).length
  return <Screen scroll={false}>
    <View style={{ flex: 1, padding: 20, gap: 12 }}>
      <Heading>Your matches</Heading>
      <Muted>{pending ? `${pending} like(s) waiting for a response.` : 'Mutual likes appear here.'}</Muted>
      {matches.map(c => <Pressable key={c.id} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })}
        style={[s.choice, { gap: 14 }]}>
        <Image source={{ uri: c.photo }} style={{ width: 56, height: 56, borderRadius: 16 }} />
        <View style={{ flex: 1 }}><Text style={s.choiceText}>{c.name}</Text><Muted>{state.messages[c.id]?.at(-1)?.text ?? 'Say hello'}</Muted></View>
        <Text style={s.label}>›</Text>
      </Pressable>)}
      {!matches.length && <Muted>Like a card in Discover to find a mutual match.</Muted>}
    </View>
    <Navigation />
  </Screen>
}
