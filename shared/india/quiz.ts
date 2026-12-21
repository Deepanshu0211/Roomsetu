import type { Question } from '../matching/types'

// Shared labels for the web quiz and household preferences.
export const vibeQuestions: { key: Question; title: string; options: [string | number, string][] }[] = [
  { key: 'sleep', title: 'Sleep schedule', options: [['early','Early bird'],['normal','Normal'],['night','Night owl']] },
  { key: 'food', title: 'Food preference', options: [['veg','Vegetarian'],['non_veg','Non-vegetarian'],['eggetarian','Eggetarian'],['no_preference','No preference']] },
  { key: 'nonveg_kitchen', title: 'Non-veg cooking in the kitchen', options: [['yes','Okay'],['no','Not okay']] },
  { key: 'cleanliness', title: 'Cleanliness', options: [[1,'Relaxed'],[2,'2'],[3,'3'],[4,'4'],[5,'Very tidy']] },
  { key: 'guests', title: 'Guests', options: [['never','Never'],['rarely','Rarely'],['sometimes','Sometimes'],['often','Often']] },
  { key: 'smoking', title: 'Smoking', options: [['no','No'],['outside_only','Outside only'],['yes','Yes']] },
  { key: 'drinking', title: 'Drinking', options: [['no','No'],['occasionally','Occasionally'],['yes','Yes']] },
  { key: 'work_hours', title: 'Work or study hours', options: [['day','Day'],['evening','Evening'],['night','Night'],['irregular','Irregular'],['work_from_home','Work from home']] },
  { key: 'social_mood', title: 'Social mood', options: [['daytime_party','Daytime party'],['nighttime_party','Nighttime party'],['balanced','Balanced'],['chill','Chill homebody'],['focused','Work-focused']] },
  { key: 'noise', title: 'Noise tolerance', options: [[1,'Quiet'],[2,'2'],[3,'3'],[4,'4'],[5,'Very tolerant']] },
]
