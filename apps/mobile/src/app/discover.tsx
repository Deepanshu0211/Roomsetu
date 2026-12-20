import { useMemo, useState } from 'react'
import { Animated, Image, PanResponder, Pressable, ScrollView, Text, View } from 'react-native'
import { rankMatches } from '../../../../lib/matching/score.ts'
import { Button, Chip, Choice, colors, Heading, Muted, Screen, s } from '../components/ui'
import { Navigation, SafetyActions } from '../components/navigation'
import { areas, candidates } from '../lib/demo'
import { useStore } from '../lib/store'

export default function Discover() {
  const { state, update } = useStore()
  const [filter, setFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [position] = useState(() => new Animated.ValueXY())
  const ranked = useMemo(() => rankMatches(state.profile, candidates, state.blocked), [state.profile, state.blocked])
  const entry = ranked.find(x => !state.swipes.some(sw => sw.id === x.candidate.id) &&
    (!filter || x.candidate.areas.includes(filter)))
  function swipe(decision: 'like' | 'pass') {
    const id = entry?.candidate.id
    if (!id) return
    const mutual = decision === 'like' && candidates.some(c => c.id === id && c.likedMe)
    update(s => s.swipes.some(sw => sw.id === id) ? s : { ...s, swipes: [...s.swipes, { id, decision }],
      // Demo candidates have a pre-set like and a scripted greeting.
      messages: mutual && !s.messages[id] ? { ...s.messages, [id]: [
        { text: 'Hi! Great to meet you.', mine: false, time: new Date().toISOString() },
      ] } : s.messages,
    })
  }
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => position.setValue({ x: g.dx, y: 0 }),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 75) swipe(g.dx > 0 ? 'like' : 'pass')
      position.setValue({ x: 0, y: 0 })
    },
    onPanResponderTerminate: () => position.setValue({ x: 0, y: 0 }),
  })
  return <Screen scroll={false}>
    <ScrollView contentContainerStyle={s.body}>
      <View style={s.row}>
        <View style={{ flex: 1 }}><Heading>Discover</Heading><Muted>People and places for your vibe</Muted></View>
        <Pressable onPress={() => setShowFilters(!showFilters)} style={{ padding: 12 }}><Text style={s.label}>Filters</Text></Pressable>
      </View>
      {showFilters && <>
        <Choice label="All areas" selected={!filter} onPress={() => setFilter('')} />
        {areas.map(a => <Choice key={a} label={a} selected={filter === a} onPress={() => setFilter(a)} />)}
      </>}
      {entry ? <>
        <Animated.View {...pan.panHandlers} style={{ transform: position.getTranslateTransform(),
          backgroundColor: colors.paper, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
          <View>
            <Image source={{ uri: entry.candidate.listingPhotos[0] || entry.candidate.photo }}
              style={{ width: '100%', height: 210, backgroundColor: colors.soft }} resizeMode="cover" />
            <View style={{ position: 'absolute', top: 12, right: 12, backgroundColor: colors.sage, padding: 9, borderRadius: 20 }}>
              <Text style={s.label}>{entry.result.score === null ? 'No score yet' : `${entry.result.score}% match`}</Text>
            </View>
          </View>
          <View style={{ padding: 17, gap: 10 }}>
            <Heading>{entry.candidate.name}, {entry.candidate.age}</Heading>
            <Muted>{entry.candidate.occupation} · {entry.candidate.areas[0]}, Kanpur</Muted>
            <Text style={s.label}>₹{entry.candidate.budget[1].toLocaleString('en-IN')} / month</Text>
            <Muted>{entry.candidate.bio}</Muted>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {entry.result.reasons.map(r => <Chip key={r}>{r}</Chip>)}
            </View>
            {entry.result.headsUp && <Muted>Heads-up · {entry.result.headsUp}</Muted>}
          </View>
        </Animated.View>
        <View style={s.row}>
          <View style={{ flex: 1 }}><Button secondary label="Pass" onPress={() => swipe('pass')} /></View>
          <View style={{ flex: 1 }}><Button label="Like" onPress={() => swipe('like')} /></View>
        </View>
        <SafetyActions id={entry.candidate.id} />
      </> : <><Heading>No more cards right now</Heading><Muted>Try another area or edit your preferences.</Muted></>}
      <Button secondary disabled={!state.swipes.length} label="Undo last swipe"
        onPress={() => update(s => ({ ...s, swipes: s.swipes.slice(0, -1) }))} />
    </ScrollView>
    <Navigation />
  </Screen>
}
