# Matching algorithm

The standalone module is in `shared/matching`. `config.ts` contains weights and the date window, `types.ts` describes inputs, and `score.ts` filters and ranks pairs.

## How it works

1. Exclude hidden or blocked profiles, incompatible roles, gender preferences, cities, areas, budgets, dates and conflicting dealbreakers.
2. Compare shared lifestyle answers. Cleanliness and noise use distance on a 1–5 scale. Other answers use symmetric compatibility matrices.
3. Divide weighted points by the weights of shared answers and round to a percentage. With no shared answers, return `null` for the score.
4. Return up to three similar traits and the largest difference. Rank eligible candidates by score, placing unscored profiles last.

## Example

An eligible seeker and host both select night owl and nighttime party, and both select cleanliness 4. Their score is 100 and one chip reads “Both enjoy nighttime parties.”

If the host selects cleanliness 2 instead, the score is 83 and the heads-up is “Different cleanliness levels.” If either marks sleep as a dealbreaker and their sleep answers differ, the pair is excluded.

## Defaults and assumptions

- Hosts and roommate finders supply a listing area, rent as a fixed budget interval, and available-from date. Seekers supply a budget range and move-in date.
- A listing may be available earlier than move-in, or up to 30 days later. Two flat-search partners must have move-in dates within 30 days.
- Smoking and drinking share the requested 15 points as 8 and 7. Kitchen preferences can be dealbreakers and otherwise do not add points.
- A missing answer cannot trigger a dealbreaker. Budget is handled as a practical filter.

## Run tests

With Node.js 24, run `node --test shared/matching/score.test.mjs` from the project root.
