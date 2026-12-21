import { useMemo, useState } from 'react'
import { Animated, PanResponder, Text, View } from 'react-native'
import type { RoommateResult } from '../lib/india-api'
import { Button, Chip, colors, Heading, Muted, s } from './ui'

type Decision = 'save' | 'pass'

function ProfileCard({ entry, onSwipe }: { entry: RoommateResult; onSwipe: (decision: Decision) => void }) {
  const [position] = useState(() => new Animated.ValueXY())
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) =>
      Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderMove: (_, gesture) => position.setValue({ x: gesture.dx, y: 0 }),
    onPanResponderRelease: (_, gesture) => {
      if (Math.abs(gesture.dx) > 75) {
        position.setValue({ x: 0, y: 0 })
        onSwipe(gesture.dx > 0 ? 'save' : 'pass')
      } else {
        Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start()
      }
    },
    onPanResponderTerminate: () => {
      Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start()
    },
  }), [onSwipe, position])
  const { profile, result } = entry
  return <Animated.View {...pan.panHandlers} style={[s.roomCard, { transform: position.getTranslateTransform() }]}>
    <View style={{ height: 150, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 82, height: 82, borderRadius: 41, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 32, fontWeight: '900', color: colors.ink }}>{profile.name.slice(0, 1).toUpperCase()}</Text>
      </View>
      <View style={s.cardBadges}><View style={s.typeBadge}>
        <Text style={s.badgeText}>{result.score === null ? 'No shared vibe answers' : result.score + '% match'}</Text>
      </View>{profile.demo && <View style={s.lightBadge}><Text style={s.badgeText}>Sample</Text></View>}</View>
    </View>
    <View style={{ padding: 18, gap: 10 }}>
      <Heading>{profile.name}, {profile.age}</Heading>
      <Muted>{profile.area}, {profile.city}</Muted>
      <Text style={s.priceText}>₹{profile.minRent.toLocaleString('en-IN')}–₹{profile.maxRent.toLocaleString('en-IN')} / month</Text>
      <Muted>{profile.bio}</Muted>
      <View style={s.wrapRow}>{result.reasons.map(reason => <Chip key={reason}>{reason}</Chip>)}</View>
      {result.headsUp && <Muted>Heads-up · {result.headsUp}</Muted>}
    </View>
  </Animated.View>
}

// Decisions are local to this search. A save does not notify the other person.
export function FlatmateDeck({ entries, onEdit }: { entries: RoommateResult[]; onEdit: () => void }) {
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [showSaved, setShowSaved] = useState(false)
  const current = entries[decisions.length]
  const saved = entries.filter((_, index) => decisions[index] === 'save')
  const decide = (decision: Decision) => setDecisions(previous =>
    previous.length < entries.length ? [...previous, decision] : previous)
  return <View style={{ gap: 12 }}>
    <Heading>Compatible flatmates</Heading>
    <Muted>Swipe right to save or left to pass. Profiles are ranked by your preferences.</Muted>
    {showSaved ? <>
      {!saved.length && <Muted>No saved profiles in this search yet.</Muted>}
      {saved.map(({ profile, result }) => <View key={profile.id} style={[s.roomCard, { padding: 16, gap: 8 }]}>
        <Text style={s.cardTitle}>{profile.name}, {profile.age}</Text>
        <Muted>{profile.area}, {profile.city}</Muted>
        <Muted>{result.score === null ? 'No shared vibe answers' : result.score + '% match'}</Muted>
      </View>)}
    </> : current ? <>
      <Muted>Profile {decisions.length + 1} of {entries.length}</Muted>
      <ProfileCard key={current.profile.id} entry={current} onSwipe={decide} />
      <View style={s.row}>
        <View style={{ flex: 1 }}><Button secondary label="Pass" onPress={() => decide('pass')} /></View>
        <View style={{ flex: 1 }}><Button label="Save" onPress={() => decide('save')} /></View>
      </View>
    </> : <Muted>{entries.length ? 'You have seen every profile in this search.' : 'No profiles match these preferences yet.'}</Muted>}
    <Button secondary label={showSaved ? 'Back to swiping' : `Saved profiles (${saved.length})`} onPress={() => setShowSaved(!showSaved)} />
    {!showSaved && <Button secondary label="Undo last swipe" disabled={!decisions.length}
      onPress={() => setDecisions(previous => previous.slice(0, -1))} />}
    <Button secondary label="Edit preferences" onPress={onEdit} />
  </View>
}
