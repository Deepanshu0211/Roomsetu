import { router } from 'expo-router'
import { Alert, Share, View } from 'react-native'
import { Button, Heading, Muted, Screen } from '../components/ui'
import { Navigation } from '../components/navigation'
import { useStore } from '../lib/store'

export default function Settings() {
  const { state, update, logout } = useStore()
  function remove() {
    Alert.alert('Delete local demo data?', 'Your profile, swipes and messages on this device will be cleared.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { logout(); router.replace('/') } },
    ])
  }
  return <Screen scroll={false}>
    <View style={{ flex: 1, padding: 20, gap: 12 }}>
      <Heading>{state.profile.name || 'Your profile'}</Heading>
      <Muted>{state.profile.occupation} · Kanpur</Muted>
      <Button secondary label="Edit profile" onPress={() => router.push({ pathname: '/profile', params: { edit: '1' } })} />
      <Button secondary label="Edit vibe quiz" onPress={() => { update(s => ({ ...s, quizStep: 0 })); router.push('/quiz') }} />
      <Button secondary label="Edit room or preferences" onPress={() => router.push('/setup')} />
      <Button secondary label={state.profile.visible ? 'Pause visibility' : 'Resume visibility'}
        onPress={() => update(s => ({ ...s, profile: { ...s.profile, visible: !s.profile.visible } }))} />
      <Button secondary label="Export local data" onPress={() => Share.share({ message: JSON.stringify(state, null, 2) })} />
      <Button secondary label="Delete local data" onPress={remove} />
    </View>
    <Navigation />
  </Screen>
}
