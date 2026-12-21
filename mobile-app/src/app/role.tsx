import { router } from 'expo-router'
import { Button, Choice, Heading, Muted, Screen } from '../components/ui'
import { useStore } from '../lib/store'
import type { Role } from '../../../shared/matching/types'

const roles: { value: Role; label: string; detail: string }[] = [
  { value: 'host', label: 'Host', detail: 'I have a room or flat vacancy.' },
  { value: 'seeker', label: 'Seeker', detail: 'I need a room or flat.' },
  { value: 'find_flat_together', label: 'Find a flat together', detail: 'I want a partner to search with.' },
  { value: 'roommate_finder', label: 'Roommate finder', detail: 'I have a place and want to share it.' },
]
export default function RoleScreen() {
  const { state, profile } = useStore()
  return <Screen back title="Your role">
    <Heading>What brings you here?</Heading>
    <Muted>Choose the option that fits you best.</Muted>
    {roles.map(r => <Choice key={r.value} label={r.label} detail={r.detail}
      selected={state.profile.role === r.value} onPress={() => profile({ role: r.value })} />)}
    <Button label="Continue" onPress={() => router.push('/profile')} />
  </Screen>
}
