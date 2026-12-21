import { describe, expect, it } from "vitest";
import { clock, daylightText, rotate, sunPosition } from "./sky";

const SUNRISE = 7 * 60 + 52;
const SUNSET = 16 * 60 + 57;

describe("sun arc", () => {
  it("sits on the horizon before sunrise and after sunset", () => {
    const early = sunPosition(300, SUNRISE, SUNSET);
    expect(early.f).toBe(0);
    expect(early.x).toBeCloseTo(28);
    expect(early.y).toBeCloseTo(70);
    const late = sunPosition(23 * 60, SUNRISE, SUNSET);
    expect(late.f).toBe(1);
    expect(late.x).toBeCloseTo(152);
    expect(late.y).toBeCloseTo(70);
  });

  it("is at the top halfway through the day", () => {
    const noon = sunPosition((SUNRISE + SUNSET) / 2, SUNRISE, SUNSET);
    expect(noon.x).toBeCloseTo(90);
    expect(noon.y).toBeCloseTo(8);
  });
});

describe("daylight text", () => {
  it("covers before, during and after daylight", () => {
    expect(daylightText(300, SUNRISE, SUNSET)).toBe("Sun rises at 07:52");
    expect(daylightText(14 * 60 + 32, SUNRISE, SUNSET)).toBe("2 h 25 min of daylight left");
    expect(daylightText(SUNSET, SUNRISE, SUNSET)).toBe("Sun has set");
  });

  it("formats minutes as a clock", () => {
    expect(clock(5)).toBe("00:05");
    expect(clock(24 * 60 + 61)).toBe("01:01");
  });
});

describe("rotate", () => {
  it("wraps around and never returns more than it has", () => {
    expect(rotate([1, 2, 3, 4], 3, 3)).toEqual([4, 1, 2]);
    expect(rotate([1, 2, 3, 4], 9, 2)).toEqual([2, 3]);
    expect(rotate([1, 2], 0, 3)).toEqual([1, 2]);
    expect(rotate([], 5, 3)).toEqual([]);
  });
});
