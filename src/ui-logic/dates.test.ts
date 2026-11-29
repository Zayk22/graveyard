import { describe, it, expect } from "vitest";
import { addDays, daysBetween, formatDay, todayUtcIso } from "./dates";

describe("todayUtcIso", () => {
  it("returns the UTC date of the given instant", () => {
    expect(todayUtcIso(new Date("2026-03-05T23:59:59Z"))).toBe("2026-03-05");
    expect(todayUtcIso(new Date("2026-03-06T00:00:00Z"))).toBe("2026-03-06");
  });
});

describe("formatDay", () => {
  it("formats with the year by default", () => {
    expect(formatDay("2026-11-28")).toBe("28 Nov 2026");
  });
  it("omits the year when asked", () => {
    expect(formatDay("2026-03-05", false)).toBe("5 Mar");
    expect(formatDay("2026-12-31", false)).toBe("31 Dec");
  });
  it("rejects dates that do not exist", () => {
    expect(() => formatDay("2026-02-30")).toThrow(RangeError);
    expect(() => formatDay("nope")).toThrow(RangeError);
  });
});

describe("addDays", () => {
  it("crosses month boundaries", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("crosses year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });
  it("handles leap days", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2024-02-29", 1)).toBe("2024-03-01");
    expect(addDays("2025-02-28", 1)).toBe("2025-03-01");
    expect(addDays("2000-02-28", 2)).toBe("2000-03-01");
    expect(addDays("2100-02-28", 1)).toBe("2100-03-01");
  });
  it("adds zero", () => {
    expect(addDays("2026-05-17", 0)).toBe("2026-05-17");
  });
});

describe("daysBetween", () => {
  it("is signed", () => {
    expect(daysBetween("2026-03-01", "2026-03-31")).toBe(30);
    expect(daysBetween("2026-03-31", "2026-03-01")).toBe(-30);
  });
  it("counts a leap year correctly", () => {
    expect(daysBetween("2024-01-01", "2025-01-01")).toBe(366);
    expect(daysBetween("2025-01-01", "2026-01-01")).toBe(365);
  });
  it("is zero for the same day", () => {
    expect(daysBetween("2026-07-04", "2026-07-04")).toBe(0);
  });
});
