import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "../slug";

describe("slugify", () => {
  it("makes readable slugs", () => {
    expect(slugify("Structural Mechanics 1")).toBe("structural-mechanics-1");
    expect(slugify("  Città & Architettura!  ")).toBe("citta-architettura");
  });
  it("never returns an empty slug", () => {
    expect(slugify("!!!")).toBe("item");
  });
});

describe("uniqueSlug", () => {
  it("adds a number when the slug is taken", async () => {
    const taken = new Set(["analysis", "analysis-2"]);
    expect(await uniqueSlug("Analysis", async (s) => taken.has(s))).toBe("analysis-3");
  });
});
