import { describe, expect, it } from "vitest";
import { scoreColor } from "./score";

describe("scoreColor", () => {
  it("returns green for a high score", () => {
    expect(scoreColor(85).text).toBe("text-emerald-600");
  });

  it("returns amber for a middle score", () => {
    expect(scoreColor(55).text).toBe("text-amber-600");
  });

  it("returns rose for a low score", () => {
    expect(scoreColor(10).text).toBe("text-rose-600");
  });

  it("treats 70 as green and 40 as amber (boundaries)", () => {
    expect(scoreColor(70).text).toBe("text-emerald-600");
    expect(scoreColor(69).text).toBe("text-amber-600");
    expect(scoreColor(40).text).toBe("text-amber-600");
    expect(scoreColor(39).text).toBe("text-rose-600");
  });

  it("handles the extremes 0 and 100", () => {
    expect(scoreColor(0).text).toBe("text-rose-600");
    expect(scoreColor(100).text).toBe("text-emerald-600");
  });
});
