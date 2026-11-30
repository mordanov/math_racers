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
