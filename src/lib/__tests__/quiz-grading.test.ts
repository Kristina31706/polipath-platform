import { describe, expect, it } from "vitest";
import { gradeAttempt, judgeQuestion, seededShuffle } from "../quiz-grading";

const single = { id: "q1", points: 1, correctChoiceIds: ["a"] };
const multiple = { id: "q2", points: 2, correctChoiceIds: ["a", "c"] };

describe("judgeQuestion", () => {
  it("marks a blank answer as blank", () => {
    expect(judgeQuestion(single, [])).toBe("blank");
  });
  it("accepts the one correct choice", () => {
    expect(judgeQuestion(single, ["a"])).toBe("correct");
  });
  it("rejects a wrong choice", () => {
    expect(judgeQuestion(single, ["b"])).toBe("wrong");
  });
  it("needs every correct choice for multiple-answer questions", () => {
    expect(judgeQuestion(multiple, ["a"])).toBe("wrong");
    expect(judgeQuestion(multiple, ["a", "c"])).toBe("correct");
    expect(judgeQuestion(multiple, ["c", "a"])).toBe("correct");
  });
  it("rejects extra choices", () => {
    expect(judgeQuestion(multiple, ["a", "b", "c"])).toBe("wrong");
  });
  it("ignores duplicate selections", () => {
    expect(judgeQuestion(single, ["a", "a"])).toBe("correct");
  });
});

describe("gradeAttempt", () => {
  const questions = [single, multiple, { id: "q3", points: 1, correctChoiceIds: ["x"] }];

  it("adds up points without a penalty", () => {
    const g = gradeAttempt(questions, new Map([["q1", ["a"]], ["q2", ["a"]]]), { wrongPenalty: 0, passPercent: 60 });
    expect(g.score).toBe(1);
    expect(g.maxScore).toBe(4);
    expect(g.percent).toBe(25);
    expect(g.passed).toBe(false);
    expect(g.counts).toEqual({ correct: 1, wrong: 1, blank: 1 });
  });

  it("takes the penalty for wrong answers but not for blanks", () => {
    const g = gradeAttempt(questions, new Map([["q1", ["a"]], ["q2", ["a", "c"]], ["q3", ["y"]]]), { wrongPenalty: 0.25, passPercent: 60 });
    expect(g.score).toBe(2.75);
    expect(g.percent).toBe(68.75);
    expect(g.passed).toBe(true);
  });

  it("never goes below zero", () => {
    const g = gradeAttempt(questions, new Map([["q1", ["b"]], ["q2", ["b"]], ["q3", ["y"]]]), { wrongPenalty: 1, passPercent: 0 });
    expect(g.score).toBe(0);
  });

  it("passes exactly at the pass mark", () => {
    const g = gradeAttempt([single, { ...single, id: "q9" }], new Map([["q1", ["a"]]]), { wrongPenalty: 0, passPercent: 50 });
    expect(g.percent).toBe(50);
    expect(g.passed).toBe(true);
  });

  it("does not pass an empty quiz", () => {
    expect(gradeAttempt([], new Map(), { wrongPenalty: 0, passPercent: 0 }).passed).toBe(false);
  });
});

describe("seededShuffle", () => {
  const items = ["a", "b", "c", "d", "e", "f"];
  it("is stable for the same seed", () => {
    expect(seededShuffle(items, "seed-1")).toEqual(seededShuffle(items, "seed-1"));
  });
  it("keeps every item exactly once", () => {
    expect([...seededShuffle(items, "seed-2")].sort()).toEqual(items);
  });
  it("does not change the input", () => {
    seededShuffle(items, "seed-3");
    expect(items).toEqual(["a", "b", "c", "d", "e", "f"]);
  });
});
