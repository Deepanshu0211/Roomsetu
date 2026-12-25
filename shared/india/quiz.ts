import type { Question } from '../matching/types'

export type VibeQuestionConfig = {
  key: Question
  title: string
  prompt: string
  kind: 'choice' | 'scale'
  options: [string | number, string][]
  scaleHint?: string
}

// Single source of truth for vibe questions across web and mobile.
export const vibeQuestions: VibeQuestionConfig[] = [
  {
    key: 'sleep',
    title: 'Sleep schedule',
    prompt: 'When do you usually sleep?',
    kind: 'choice',
    options: [['early', 'Early bird'], ['normal', 'Normal'], ['night', 'Night owl']],
  },
  {
    key: 'food',
    title: 'Food preference',
    prompt: 'What is your food preference?',
    kind: 'choice',
    options: [['veg', 'Vegetarian'], ['non_veg', 'Non-vegetarian'], ['eggetarian', 'Eggetarian'], ['no_preference', 'No preference']],
  },
  {
    key: 'nonveg_kitchen',
    title: 'Non-veg cooking in the kitchen',
    prompt: 'Is non-veg cooking okay in the shared kitchen?',
    kind: 'choice',
    options: [['yes', 'Okay'], ['no', 'Not okay']],
  },
  {
    key: 'cleanliness',
    title: 'Cleanliness',
    prompt: 'How tidy do you like your home?',
    kind: 'scale',
    scaleHint: '1 = relaxed · 5 = very tidy',
    options: [[1, 'Relaxed'], [2, '2'], [3, '3'], [4, '4'], [5, 'Very tidy']],
  },
  {
    key: 'guests',
    title: 'Guests',
    prompt: 'How often do you have guests?',
    kind: 'choice',
    options: [['never', 'Never'], ['rarely', 'Rarely'], ['sometimes', 'Sometimes'], ['often', 'Often']],
  },
  {
    key: 'smoking',
    title: 'Smoking',
    prompt: 'What is your smoking preference?',
    kind: 'choice',
    options: [['no', 'No'], ['outside_only', 'Outside only'], ['yes', 'Yes']],
  },
  {
    key: 'drinking',
    title: 'Drinking',
    prompt: 'What is your drinking preference?',
    kind: 'choice',
    options: [['no', 'No'], ['occasionally', 'Occasionally'], ['yes', 'Yes']],
  },
  {
    key: 'work_hours',
    title: 'Work or study hours',
    prompt: 'When do you study or work?',
    kind: 'choice',
    options: [['day', 'Day'], ['evening', 'Evening'], ['night', 'Night'], ['irregular', 'Irregular'], ['work_from_home', 'Work from home']],
  },
  {
    key: 'social_mood',
    title: 'Social mood',
    prompt: 'What is your social mood?',
    kind: 'choice',
    options: [['daytime_party', 'Daytime party'], ['nighttime_party', 'Nighttime party'], ['balanced', 'Balanced'], ['chill', 'Chill homebody'], ['focused', 'Work-focused']],
  },
  {
    key: 'noise',
    title: 'Noise tolerance',
    prompt: 'How much noise can you comfortably handle?',
    kind: 'scale',
    scaleHint: '1 = quiet · 5 = very tolerant',
    options: [[1, 'Quiet'], [2, '2'], [3, '3'], [4, '4'], [5, 'Very tolerant']],
  },
]

export type QuizItem = Pick<VibeQuestionConfig, 'key' | 'title' | 'prompt' | 'kind'> & {
  options?: [string | number, string][]
  scaleHint?: string
}

export function getQuizQuestions(options?: { includeBudget?: boolean }): QuizItem[] {
  const items: QuizItem[] = vibeQuestions.map(({ key, title, prompt, kind, options: opts, scaleHint }) => ({
    key,
    title,
    prompt,
    kind,
    options: opts,
    scaleHint,
  }))
  if (options?.includeBudget) {
    items.push({
      key: 'budget',
      title: 'Monthly budget',
      prompt: 'What is your monthly budget ceiling?',
      kind: 'scale',
    })
  }
  return items
}

export function findVibeOptionValue(key: Question, raw: string): string | number | undefined {
  return vibeQuestions.find(q => q.key === key)?.options.find(([v]) => String(v) === raw)?.[0]
}
