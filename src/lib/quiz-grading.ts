/**
 * Quiz grading. Pure functions with no database access, so they are easy to test.
 *
 * Rules:
 * - SINGLE: the one correct choice earns the question's points.
 * - MULTIPLE: all correct choices and nothing else earns the points (all or nothing).
 * - A wrong answer loses `wrongPenalty` points. A blank answer never loses points.
 * - The total never goes below zero.
 */

export type GradableQuestion = {
  id: string;
  points: number;
  correctChoiceIds: string[];
};

export type QuestionResult = "correct" | "wrong" | "blank";

export type GradeResult = {
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  results: Record<string, QuestionResult>;
  counts: Record<QuestionResult, number>;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function judgeQuestion(question: GradableQuestion, selected: readonly string[]): QuestionResult {
  const chosen = new Set(selected);
  if (chosen.size === 0) return "blank";
  const correct = new Set(question.correctChoiceIds);
  if (chosen.size !== correct.size) return "wrong";
  for (const id of chosen) if (!correct.has(id)) return "wrong";
  return "correct";
}

export function gradeAttempt(
  questions: readonly GradableQuestion[],
  answers: ReadonlyMap<string, readonly string[]>,
  options: { wrongPenalty: number; passPercent: number },
): GradeResult {
  let score = 0;
  let maxScore = 0;
  const results: Record<string, QuestionResult> = {};
  const counts: Record<QuestionResult, number> = { correct: 0, wrong: 0, blank: 0 };

  for (const q of questions) {
    maxScore += q.points;
    const result = judgeQuestion(q, answers.get(q.id) ?? []);
    results[q.id] = result;
    counts[result]++;
    if (result === "correct") score += q.points;
    else if (result === "wrong") score -= Math.max(0, options.wrongPenalty);
  }

  score = round2(Math.max(0, score));
  maxScore = round2(maxScore);
  const percent = maxScore > 0 ? round2((score / maxScore) * 100) : 0;
  return { score, maxScore, percent, passed: maxScore > 0 && percent >= options.passPercent, results, counts };
}

/** Deterministic shuffle: the same seed always gives the same order. */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  const next = () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
