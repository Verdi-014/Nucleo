import { describe, expect, it } from "vitest";
import { average, bestStudyWeekday, moodBySleep, weeklySums } from "@/lib/domain/stats";

describe("stats", () => {
  it("weeklySums groups by Monday-start weeks, oldest first", () => {
    const r = weeklySums([{ date: "2026-12-14", value: 30 }, { date: "2026-12-20", value: 20 }, { date: "2026-12-08", value: 10 }], "2026-12-19", 3);
    expect(r).toEqual([
      { weekStart: "2026-11-30", value: 0 },
      { weekStart: "2026-12-07", value: 10 },
      { weekStart: "2026-12-14", value: 50 },
    ]);
  });
  it("moodBySleep splits by threshold and ignores missing data", () => {
    const r = moodBySleep(
      [{ date: "a", mood: 4 }, { date: "b", mood: 2 }, { date: "c", mood: 5 }, { date: "d", mood: null }],
      [{ date: "a", sleep_hours: 8 }, { date: "b", sleep_hours: 5.5 }, { date: "c", sleep_hours: 7 }, { date: "d", sleep_hours: 4 }],
    );
    expect(r).toEqual({ enough: 4.5, little: 2, samples: 3 });
  });
  it("bestStudyWeekday", () => {
    expect(bestStudyWeekday([])).toBeNull();
    expect(bestStudyWeekday([{ date: "2026-12-14", minutes: 25 }, { date: "2026-12-16", minutes: 50 }])).toBe(2);
  });
  it("average skips nulls", () => {
    expect(average([1, null, 2])).toBe(1.5);
    expect(average([])).toBeNull();
  });
});
