# Multiple-Choice Answers for Tiers 1–2 — Design

## Goal

On difficulty tiers 1 and 2, the race screen shows four answer buttons (exactly one
correct) instead of the numeric input field. Tiers 3–6 are unchanged.

## Decisions

- **Scope:** tiers 1 and 2 only, in every race mode.
- **Interaction:** tapping a choice submits it immediately; there is no separate
  "Submit" button.
- **Frontend-only:** the backend is unchanged and still validates the submitted
  number via `submitRaceAnswer`.

## Components

### `generateAnswerChoices(problem: Problem): number[]` (`frontend/src/engine/math/`)

- Returns 4 unique, non-negative integers, one of which is `problem.answer`.
- Distractors are 3 values picked from `answer ± 1..3`, excluding negatives. The
  `+1..+3` side always exists, so there are always at least 3 candidates.
- Picking and shuffling use `createRng` seeded from `problem.seed` mixed with the
  operation and operands. All problems in a set share `problem.seed`, so seeding
  from it alone would put the correct answer in the same slot every time. The same
  problem always produces the same choices (no reshuffling on re-render).

### `RaceScreenPage`

- If `problem.tier` is 1 or 2, render a 2×2 grid of large buttons (each at least
  `tokens.touchTarget` tall) instead of the `<input>` and the "Submit" button.
- `handleSubmit` accepts an optional `answerOverride: string`. A button click calls
  `handleSubmit(String(choice))`. Pending-answer, timeout, offline and error handling
  stay the same.
- Buttons are disabled while `submittingAnswer` is true.
- Each button's accessible name is its number. The group is labelled with the
  existing question aria-label.

## Testing

- Unit tests for `generateAnswerChoices`: 4 unique values; exactly one equals
  `answer`; no negatives (including `answer = 0`); deterministic for the same seed.
- `RaceScreenPage.test.tsx`: on a tier 1 problem, choice buttons are shown and there
  is no number input, and clicking a choice submits that value; on tier 3 the input
  is still shown.

## Out of scope

- Keyboard shortcuts for choices, backend changes, and any change to tiers 3–6.
