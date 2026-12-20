import test from 'node:test'
import assert from 'node:assert/strict'
import { filterReason, rankMatches, scoreMatch } from './score.ts'

const seeker = {
  id: 'a', role: 'seeker', gender: 'woman', genderPreference: 'any',
  city: 'Kanpur', areas: ['Kalyanpur'], budget: [6000, 9000], date: '2027-01-15',
  answers: { sleep: { value: 'night' }, cleanliness: { value: 4 }, social_mood: { value: 'nighttime_party' } },
}
const host = {
  ...seeker, id: 'b', role: 'host', gender: 'man', budget: [8000, 8000], date: '2027-01-01',
}

test('matching lifestyles score 100 and explain the match', () => {
  const result = scoreMatch(seeker, host)
  assert.equal(result.eligible, true)
  assert.equal(result.score, 100)
  assert.ok(result.reasons.includes('Both enjoy nighttime parties'))
})
test('ordinal distance lowers the score and produces a heads-up', () => {
  const result = scoreMatch(seeker, { ...host, answers: { ...host.answers, cleanliness: { value: 2 } } })
  assert.equal(result.score, 83)
  assert.equal(result.headsUp, 'Different cleanliness levels')
})
test('either person can set a dealbreaker', () => {
  const other = { ...host, answers: { sleep: { value: 'early', dealbreaker: true } } }
  assert.equal(filterReason(seeker, other), 'Dealbreaker: sleep')
  assert.equal(filterReason(other, seeker), 'Dealbreaker: sleep')
  assert.equal(filterReason(
    { ...seeker, answers: { nonveg_kitchen: { value: false, dealbreaker: true } } },
    { ...host, answers: { nonveg_kitchen: { value: true } } },
  ), 'Dealbreaker: nonveg_kitchen')
})
test('practical filters and blocks exclude unsuitable pairs', () => {
  assert.equal(filterReason(seeker, { ...host, genderPreference: 'men' }), 'Gender preference')
  assert.equal(filterReason(seeker, { ...host, budget: [10000, 12000] }), 'Budget mismatch')
  assert.equal(filterReason(seeker, { ...host, areas: ['Civil Lines'] }), 'Area mismatch')
  assert.equal(filterReason(seeker, { ...host, date: '2027-03-01' }), 'Date mismatch')
  assert.equal(filterReason(seeker, { ...host, date: '2027-02-31' }), 'Invalid date')
  assert.equal(filterReason(seeker, host, true), 'Unavailable profile')
})
test('roommate finders can pair with seekers; flat searchers pair together', () => {
  assert.equal(filterReason(seeker, { ...host, role: 'roommate_finder' }), null)
  assert.equal(filterReason({ ...seeker, role: 'find_flat_together' },
    { ...host, role: 'find_flat_together', budget: [7000, 10000] }), null)
  assert.equal(filterReason(seeker, { ...host, role: 'seeker' }), 'Role mismatch')
})
test('skips do not reduce the score; no shared answers gives no score', () => {
  assert.equal(scoreMatch(seeker, { ...host, answers: { sleep: { value: 'night' } } }).score, 100)
  assert.equal(scoreMatch(seeker, { ...host, answers: {} }).score, null)
})
test('ranking removes ineligible candidates and sorts by score', () => {
  const ranked = rankMatches(seeker, [
    { ...host, id: 'c', answers: {} }, { ...host, id: 'd', city: 'Delhi' }, host,
  ])
  assert.deepEqual(ranked.map(x => x.candidate.id), ['b', 'c'])
})
