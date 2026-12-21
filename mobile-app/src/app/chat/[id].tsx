import { useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { Button, colors, Field, Heading, Muted, Screen } from '../../components/ui'
import { SafetyActions } from '../../components/navigation'
import { candidates } from '../../lib/demo'
import { useStore } from '../../lib/store'

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state, update } = useStore()
  const [draft, setDraft] = useState('')
  const person = candidates.find(c => c.id === id && c.likedMe)
  const matched = person && !state.blocked.includes(id) && state.swipes.some(sw => sw.id === id && sw.decision === 'like')
  function send() {
    const text = draft.trim()
    if (!text || !matched) return
    update(s => ({ ...s, messages: { ...s.messages,
      [id]: [...(s.messages[id] ?? []), { text, mine: true, time: new Date().toISOString() }] } }))
    setDraft('')
  }
  return <Screen back title={person?.name ?? 'Chat'} scroll={false}>
    {!matched ? <View style={{ padding: 20 }}><Muted>This conversation is unavailable.</Muted></View> :
      !state.tipsSeen ? <View style={{ padding: 20, gap: 14 }}>
        <Heading>Before you chat</Heading>
        <Muted>Meet in a public place first. Avoid sharing financial details. Use report or block whenever you feel uncomfortable.</Muted>
        <Button label="Got it, open chat" onPress={() => update(s => ({ ...s, tipsSeen: true }))} />
      </View> :
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
            <Muted>Demo conversation with {person.name}</Muted>
            {(state.messages[id] ?? []).map((m, i) => <View key={i} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start',
              backgroundColor: m.mine ? colors.sage : colors.paper, borderRadius: 16, padding: 12, maxWidth: '85%' }}>
              <Text style={{ color: colors.ink }}>{m.text}</Text>
            </View>)}
          </ScrollView>
          <View style={{ padding: 16, gap: 8 }}>
            <SafetyActions id={id} />
            <Field value={draft} onChangeText={setDraft} placeholder="Write a message" maxLength={2000} />
            <Button label="Send" disabled={!draft.trim()} onPress={send} />
          </View>
        </KeyboardAvoidingView>}
  </Screen>
}
