import { router } from 'expo-router'
import { useState } from 'react'
import { Switch, Text, View } from 'react-native'
import { Button, colors, Heading, Muted, Screen, s } from '../components/ui'
import { useStore } from '../lib/store'

export default function SignIn() {
  const [consent, setConsent] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const { startSession } = useStore()
  return <Screen back title="Sign in">
    <Heading>Welcome to Roomsetu</Heading>
    <Muted>This preview uses a local demo profile. Use fictional details while exploring.</Muted>
    <View style={s.row}>
      <Text style={[s.label, { flex: 1 }]}>I agree to save demo details on this device (auto-expires)</Text>
      <Switch value={consent} onValueChange={setConsent} trackColor={{ true: colors.accent }} />
    </View>
    <View style={s.row}>
      <Text style={[s.label, { flex: 1 }]}>Remember session for 30 days</Text>
      <Switch value={rememberMe} onValueChange={setRememberMe} trackColor={{ true: colors.accent }} />
    </View>
    <Button disabled={!consent} label="Continue with demo profile" onPress={() => {
      startSession({ rememberMe })
      router.push('/role')
    }} />
    <Muted>Live phone verification and Google sign-in are not connected in this preview.</Muted>
  </Screen>
}
