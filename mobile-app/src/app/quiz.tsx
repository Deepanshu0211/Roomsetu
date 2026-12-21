import { router } from 'expo-router'
import { Switch, Text, View } from 'react-native'
import { Button, Choice, colors, Heading, Muted, Range, Screen, s } from '../components/ui'
import { useStore } from '../lib/store'
import type { Question } from '../../../shared/matching/types'

type QuizItem = { key: Question; title: string; options?: [string, string][]; scale?: boolean }
const questions: QuizItem[] = [
  { key: 'sleep', title: 'When do you usually sleep?', options: [['early', 'Early bird'], ['normal', 'Normal schedule'], ['night', 'Night owl']] },
  { key: 'food', title: 'What is your food preference?', options: [['veg', 'Vegetarian'], ['non_veg', 'Non-vegetarian'], ['eggetarian', 'Eggetarian'], ['no_preference', 'No preference']] },
  { key: 'nonveg_kitchen', title: 'Is non-veg cooking okay in the shared kitchen?', options: [['yes', 'Yes'], ['no', 'No']] },
  { key: 'cleanliness', title: 'How tidy do you like your home?', scale: true },
  { key: 'guests', title: 'How often do you have guests?', options: [['never', 'Never'], ['rarely', 'Rarely'], ['sometimes', 'Sometimes'], ['often', 'Often']] },
  { key: 'smoking', title: 'What is your smoking preference?', options: [['no', 'No smoking'], ['outside_only', 'Outside only'], ['yes', 'Yes']] },
  { key: 'drinking', title: 'What is your drinking preference?', options: [['no', 'No'], ['occasionally', 'Occasionally'], ['yes', 'Yes']] },
  { key: 'work_hours', title: 'When do you study or work?', options: [['day', 'Day'], ['evening', 'Evening'], ['night', 'Night'], ['irregular', 'Irregular'], ['work_from_home', 'Work from home']] },
  { key: 'social_mood', title: 'What is your social mood?', options: [['daytime_party', 'Daytime party'], ['nighttime_party', 'Nighttime party'], ['balanced', 'Balanced'], ['chill', 'Chill homebody'], ['focused', 'Workaholic / focused']] },
  { key: 'noise', title: 'How much noise can you comfortably handle?', scale: true },
  { key: 'budget', title: 'What is your monthly budget ceiling?' },
]
export default function Quiz() {
  const { state, update } = useStore()
  const index = Math.min(state.quizStep, questions.length - 1)
  const q = questions[index], answer = state.profile.answers[q.key]
  function save(value: string | number, dealbreaker = answer?.dealbreaker ?? false) {
    update(s => ({ ...s, profile: { ...s.profile,
      answers: { ...s.profile.answers, [q.key]: { value, dealbreaker } },
      ...(q.key === 'budget' && typeof value === 'number' ? { budget: [Math.min(s.profile.budget[0], value), value] as [number, number] } : {}),
    } }))
  }
  function advance(skip = false) {
    update(s => {
      const answers = { ...s.profile.answers }
      if (skip) delete answers[q.key]
      return { ...s, profile: { ...s.profile, answers }, quizStep: Math.min(index + 1, questions.length - 1) }
    })
    if (index === questions.length - 1) router.replace(state.complete ? '/settings' : '/setup')
  }
  return <Screen back title="Vibe quiz">
    <Muted>Question {index + 1} of {questions.length}</Muted>
    <View style={s.track}><View style={[s.fill, { width: `${((index + 1) / questions.length) * 100}%` }]} /></View>
    <Heading>{q.title}</Heading>
    {q.scale && <>
      <Muted>{q.key === 'cleanliness' ? '1 = relaxed · 5 = very tidy' : '1 = quiet · 5 = very tolerant'}</Muted>
      {[1, 2, 3, 4, 5].map(v => <Choice key={v} label={String(v)} selected={answer?.value === v} onPress={() => save(v)} />)}
    </>}
    {q.options?.map(([value, label]) => <Choice key={value} label={label} selected={answer?.value === value} onPress={() => save(value)} />)}
    {q.key === 'budget' && <>
      <Muted>₹{state.profile.budget[0].toLocaleString('en-IN')}–₹{state.profile.budget[1].toLocaleString('en-IN')} per month</Muted>
      <Muted>Minimum</Muted>
      <Range min={0} max={state.profile.budget[1]} step={500} value={state.profile.budget[0]}
        onChange={v => update(s => ({ ...s, profile: { ...s.profile, budget: [v, s.profile.budget[1]] } }))} />
      <Muted>Maximum</Muted>
      <Range min={3000} max={30000} step={500} value={state.profile.budget[1]} onChange={v => save(v)} />
      {!answer && <Button secondary label="Use current budget" onPress={() => save(state.profile.budget[1])} />}
    </>}
    <View style={s.row}>
      <Text style={[s.label, { flex: 1 }]}>Dealbreaker</Text>
      <Switch value={answer?.dealbreaker ?? false} disabled={!answer}
        onValueChange={v => { if (answer) save(answer.value as string | number, v) }}
        trackColor={{ true: colors.accent }} />
    </View>
    <Muted>A different answer will exclude a match when this is on.</Muted>
    <Button label={index === questions.length - 1 ? 'Finish quiz' : 'Continue'} onPress={() => advance()} />
    <Button secondary label="Skip question" onPress={() => advance(true)} />
    {index > 0 && <Button secondary label="Previous question" onPress={() => update(s => ({ ...s, quizStep: index - 1 }))} />}
  </Screen>
}
