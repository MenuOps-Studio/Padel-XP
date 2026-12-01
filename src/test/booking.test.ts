import { describe, expect, it } from "vitest";

import type { CourtDuration } from "@/data/clubConfig";
import {
  calculateTotal,
  getAvailableCourtIds,
  getSlotPrice,
  getStartTimes,
  isCourtAvailable,
  isValidGreekMobile,
  type Booking,
} from "@/lib/booking";

const existingBooking: Booking = {
  id: "existing",
  courtId: "court-1",
  dateKey: "2026-12-01",
  startTime: "18:00",
  duration: 90,
};

describe("Padel XP booking rules", () => {
  it("charges 24€ daytime and 28€ evening for 60 minutes", () => {
    expect(getSlotPrice("09:00", 60)).toBe(24);
    expect(getSlotPrice("16:59", 60)).toBe(24);
    expect(getSlotPrice("17:00", 60)).toBe(28);
    expect(getSlotPrice("22:00", 60)).toBe(28);
  });

  it("charges the confirmed flat 12€ price for 90 minutes, day and evening", () => {
    const durations: CourtDuration = 90;
    expect(getSlotPrice("09:00", durations)).toBe(12);
    expect(getSlotPrice("17:00", durations)).toBe(12);
    expect(getSlotPrice("21:00", durations)).toBe(12);
  });

  it("offers 22:00 for 60 minutes but ends 90-minute starts at 21:00", () => {
    expect(getStartTimes(60).at(-1)).toBe("22:00");
    expect(getStartTimes(90).at(-1)).toBe("21:00");
    expect(getStartTimes(90)).not.toContain("22:00");
  });

  it("blocks overlapping reservations on the same court and date", () => {
    expect(
      isCourtAvailable("court-1", "2026-12-01", "19:00", 60, [existingBooking]),
    ).toBe(false);
    expect(
      isCourtAvailable("court-1", "2026-12-01", "20:00", 60, [existingBooking]),
    ).toBe(true);
    expect(
      isCourtAvailable("court-2", "2026-12-01", "19:00", 60, [existingBooking]),
    ).toBe(true);
  });

  it("immediately removes a confirmed court and time from availability", () => {
    const before = getAvailableCourtIds("2026-12-01", "19:00", 60, []);
    const after = getAvailableCourtIds("2026-12-01", "19:00", 60, [existingBooking]);

    expect(before).toEqual(["court-1", "court-2"]);
    expect(after).toEqual(["court-2"]);
  });

  it("adds 3€ per racket and 6€ per ball box to the court price", () => {
    expect(calculateTotal({ startTime: "18:00", duration: 60 }, 2, 1)).toBe(40);
    expect(calculateTotal({ startTime: "18:00", duration: 90 }, 2, 1)).toBe(24);
  });

  it("accepts only ten-digit Greek mobile numbers beginning with 69", () => {
    expect(isValidGreekMobile("697 476 7466")).toBe(true);
    expect(isValidGreekMobile("6974767466")).toBe(true);
    expect(isValidGreekMobile("2174767466")).toBe(false);
    expect(isValidGreekMobile("697476746")).toBe(false);
  });
});
