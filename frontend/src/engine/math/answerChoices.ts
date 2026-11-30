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
