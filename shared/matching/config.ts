// Change these weights and timing limits to tune the feed.
export const matchingConfig = {
  dateWindowDays: 30,
  weights: {
    sleep: 15, cleanliness: 15, food: 10, guests: 10,
    smoking: 8, drinking: 7, work_hours: 10, social_mood: 15, noise: 10,
  },
}
