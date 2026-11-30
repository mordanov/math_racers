# Multiple-Choice Answers for Tiers 1–2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On tiers 1–2 the race screen shows 4 answer buttons (one correct) instead of a number input; tapping a button submits immediately.

**Architecture:** A pure function `generateAnswerChoices(problem)` in `frontend/src/engine/math/` produces deterministic choices. `RaceScreenPage` renders the choices when `problem.tier <= 2` and passes the chosen value to the existing `handleSubmit` via a new optional argument. The backend is unchanged.

**Tech Stack:** React 18 + TypeScript, Vitest + Testing Library, pnpm.

Spec: `docs/superpowers/specs/2026-11-30-multiple-choice-easy-tiers-design.md`

---

## File Structure

- Create `frontend/src/engine/math/answerChoices.ts`: `generateAnswerChoices`.
- Create `frontend/src/engine/math/answerChoices.test.ts`: unit tests.
- Modify `frontend/src/engine/math/index.ts`: re-export.
- Modify `frontend/src/pages/RaceScreenPage.tsx`: `handleSubmit(answerOverride?)` and the choice grid.
- Modify `frontend/src/pages/RaceScreenPage.test.tsx`: change the shared fixture to tier 3 so the existing input tests still cover the input path, and add tier-1 tests.

---

### Task 1: `generateAnswerChoices` contract

**Files:** Create `frontend/src/engine/math/answerChoices.ts`; Modify `frontend/src/engine/math/index.ts`

- [ ] **Step 1: Write the contract (stub)**

```ts
import type { Problem } from './types';

export function generateAnswerChoices(problem: Problem): number[] {
  void problem;
  throw new Error('Not implemented');
}
```

- [ ] **Step 2: Re-export from `index.ts`** by adding this after the `selectTier` export:

```ts
export { generateAnswerChoices } from './answerChoices';
```

- [ ] **Step 3: Type-check.** Run `cd frontend && pnpm tsc --noEmit`. Expected: no errors.

### Task 2: Unit tests (failing)

**Files:** Create `frontend/src/engine/math/answerChoices.test.ts`

- [ ] **Step 1: Write the tests**

```ts
import { describe, expect, it } from 'vitest';
import { generateAnswerChoices } from './answerChoices';
import { generateProblemSet } from './generator';
import type { Problem } from './types';

function makeProblem(overrides: Partial<Problem> = {}): Problem {
  return {
    id: 'p1',
    operation: 'addition',
    operand_a: 3,
    operand_b: 4,
    answer: 7,
    tier: 1,
    seed: 42,
    ...overrides,
  };
}

describe('generateAnswerChoices', () => {
  it('returns four unique non-negative choices with exactly one correct answer', () => {
    for (const tier of [1, 2] as const) {
      for (const problem of generateProblemSet(tier, 7, 200).problems) {
        const choices = generateAnswerChoices(problem);
        expect(choices).toHaveLength(4);
        expect(new Set(choices).size).toBe(4);
        expect(choices.filter((choice) => choice === problem.answer)).toHaveLength(1);
        expect(choices.every((choice) => Number.isInteger(choice) && choice >= 0)).toBe(true);
      }
    }
  });

  it('still produces four choices when the answer is zero', () => {
    const choices = generateAnswerChoices(
      makeProblem({ operation: 'subtraction', operand_a: 5, operand_b: 5, answer: 0 }),
    );
    expect([...choices].sort((a, b) => a - b)).toEqual([0, 1, 2, 3]);
  });

  it('is deterministic for the same problem', () => {
    expect(generateAnswerChoices(makeProblem())).toEqual(generateAnswerChoices(makeProblem()));
  });

  it('varies the slot of the correct answer across problems that share a set seed', () => {
    const problems = generateProblemSet(1, 99, 40).problems;
    const slots = new Set(
      problems.map((problem) => generateAnswerChoices(problem).indexOf(problem.answer)),
    );
    expect(slots.size).toBeGreaterThan(1);
  });
});
```

- [ ] **Step 2: Run and confirm the failure.** Run `cd frontend && pnpm vitest run src/engine/math/answerChoices.test.ts`. Expected: FAIL with "Not implemented".

### Task 3: Implement `generateAnswerChoices`

**Files:** Modify `frontend/src/engine/math/answerChoices.ts`

- [ ] **Step 1: Replace the stub**

```ts
import { createRng } from './rng';
import type { Problem } from './types';

const CHOICE_COUNT = 4;
const MAX_DISTRACTOR_OFFSET = 3;

// Problems in a set share `seed`, so mix in the problem itself to vary the correct slot.
function choiceSeed(problem: Problem): number {
  const key = `${problem.seed}:${problem.operation}:${problem.operand_a}:${problem.operand_b}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193);
  }
  return hash >>> 0;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function generateAnswerChoices(problem: Problem): number[] {
  const rng = createRng(choiceSeed(problem));
  const candidates: number[] = [];
  for (let offset = 1; offset <= MAX_DISTRACTOR_OFFSET; offset++) {
    candidates.push(problem.answer + offset);
    if (problem.answer - offset >= 0) candidates.push(problem.answer - offset);
  }
  const distractors = shuffle(candidates, rng).slice(0, CHOICE_COUNT - 1);
  return shuffle([problem.answer, ...distractors], rng);
}
```

- [ ] **Step 2: Run the tests.** Run `cd frontend && pnpm vitest run src/engine/math/answerChoices.test.ts`. Expected: 4 passed.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/engine/math/answerChoices.ts frontend/src/engine/math/answerChoices.test.ts frontend/src/engine/math/index.ts
git commit -m "feat: generate multiple-choice answers for easy tiers"
```

### Task 4: Race screen tests (failing)

**Files:** Modify `frontend/src/pages/RaceScreenPage.test.tsx`

- [ ] **Step 1: Move the shared fixture to tier 3.** The existing input tests use the shared `problem` fixture (line 32). Change its `tier: 1 as const` to `tier: 3 as const`, and add a tier-1 fixture after it:

```ts
const easyProblem = { ...problem, tier: 1 as const };
```

- [ ] **Step 2: Add the tests** inside `describe('RaceScreenPage', ...)`, after the test `'submits the player answer and uses its result for feedback'`:

```tsx
  it('shows four answer choices instead of the input on tier 1', () => {
    vi.mocked(useRaceEngineModule.useRaceEngine).mockReturnValue(
      makeEngineReturn({
        state: 'RACING',
        currentObstacle: 0,
        obstacleClockMs: 500,
        runners: [
          {
            runnerId: 'player',
            isHuman: true,
            totalDistanceMetres: 0,
            obstaclesCompleted: 0,
            obstacleResults: [],
            finishTime: null,
          },
        ],
        problemSet: {
          seed: 1,
          tier: 1 as const,
          count: 8,
          problems: Array.from({ length: 8 }, () => easyProblem),
        },
      }),
    );
    renderPage();
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'What is 3 + 4?' });
    expect(within(group).getAllByRole('button')).toHaveLength(4);
    expect(within(group).getByRole('button', { name: '7' })).toBeInTheDocument();
  });

  it('submits a tapped answer choice immediately', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    const submitAnswer = vi.fn().mockReturnValue({ isCorrect: true });
    vi.mocked(useRaceEngineModule.useRaceEngine).mockReturnValue(
      makeEngineReturn({
        state: 'RACING',
        currentObstacle: 0,
        obstacleClockMs: 500,
        runners: [
          {
            runnerId: 'player',
            isHuman: true,
            totalDistanceMetres: 0,
            obstaclesCompleted: 0,
            obstacleResults: [],
            finishTime: null,
          },
        ],
        problemSet: {
          seed: 1,
          tier: 1 as const,
          count: 8,
          problems: Array.from({ length: 8 }, () => easyProblem),
        },
        submitAnswer,
      }),
    );
    renderPage();
    const group = screen.getByRole('group', { name: 'What is 3 + 4?' });
    await user.click(within(group).getByRole('button', { name: '7' }));
    await waitFor(() =>
      expect(submitAnswer).toHaveBeenCalledWith({
        answer: '7',
        isCorrect: true,
        responseTimeMs: 500,
      }),
    );
    expect(raceApiModule.submitRaceAnswer).toHaveBeenCalledWith('r1', 0, 'addition', '7');
  });
```

- [ ] **Step 3: Add `within` to the Testing Library import** on line 1:

```ts
import { render, screen, act, waitFor, fireEvent, within } from '@testing-library/react';
```

- [ ] **Step 4: Run and confirm the failure.** Run `cd frontend && pnpm vitest run src/pages/RaceScreenPage.test.tsx`. Expected: the two new tests FAIL (no group/buttons); every other test PASSES.

### Task 5: Choice grid on the race screen

**Files:** Modify `frontend/src/pages/RaceScreenPage.tsx`

- [ ] **Step 1: Import the generator** next to the other `../engine/math` imports:

```ts
import { generateAnswerChoices } from '../engine/math/answerChoices';
```

- [ ] **Step 2: Add an override to `handleSubmit`** (line 195). Change the signature and the answer selection:

```ts
  const handleSubmit = useCallback(async (answerOverride?: string): Promise<void> => {
```

```ts
    const submittedAnswer = timedOut ? '' : (pendingAnswer?.answer ?? answerOverride ?? answerInput);
```

The existing callers (`void handleSubmit()` in the timeout effect, the Enter key handler and the Submit button) pass no argument, so their behavior is unchanged.

- [ ] **Step 3: Render the choices for tiers 1–2.** In the problem card, replace the `<input ... />` element and the `<div style={{ marginTop: tokens.spacing.md }}>` block containing the Submit button with:

```tsx
          {problem.tier <= 2 ? (
            <div
              role="group"
              aria-label={t('What is {{first}} {{operator}} {{second}}?', {
                first: problem.operand_a,
                operator: OP_SYMBOL[problem.operation] ?? '?',
                second: problem.operand_b,
              })}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: tokens.spacing.sm,
                maxWidth: 320,
                margin: '0 auto',
              }}
            >
              {generateAnswerChoices(problem).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => void handleSubmit(String(choice))}
                  disabled={submittingAnswer}
                  style={{
                    padding: tokens.spacing.sm,
                    background: tokens.color.primary,
                    color: tokens.color.textOnPrimary,
                    borderRadius: tokens.radius.md,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 32,
                    fontWeight: 800,
                    minHeight: tokens.touchTarget,
                  }}
                >
                  {choice}
                </button>
              ))}
            </div>
          ) : (
            <>
              {/* existing <input ... /> element, unchanged */}
              {/* existing <div style={{ marginTop: tokens.spacing.md }}> Submit button block, unchanged */}
            </>
          )}
```

Move the two existing elements into the fragment verbatim. Do not retype them.

- [ ] **Step 4: Run the page tests.** Run `cd frontend && pnpm vitest run src/pages/RaceScreenPage.test.tsx`. Expected: all pass.

- [ ] **Step 5: Lint, format and type-check the frontend.** Run `cd frontend && pnpm prettier --write src/pages/RaceScreenPage.tsx src/pages/RaceScreenPage.test.tsx src/engine/math && pnpm eslint src/pages/RaceScreenPage.tsx src/engine/math && pnpm tsc --noEmit`. Expected: no errors.

- [ ] **Step 6: Run the full frontend unit suite.** Run `cd frontend && pnpm vitest run`. Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/pages/RaceScreenPage.tsx frontend/src/pages/RaceScreenPage.test.tsx
git commit -m "feat: multiple-choice answers on tiers 1-2"
```
