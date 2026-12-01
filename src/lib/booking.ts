import {
  COURTS,
  MOCK_BOOKINGS,
  OPERATING_HOURS,
  PRICING_RULES,
  RENTAL_ADDONS,
  type CourtDuration,
  type CourtId,
  type MockBooking,
} from "@/data/mockData";

export interface BookingDate {
  key: string;
  date: Date;
  primaryLabel: string;
  secondaryLabel: string;
  fullLabel: string;
}

export interface Booking {
  id: string;
  courtId: CourtId;
  dateKey: string;
  startTime: string;
  duration: CourtDuration;
}

export interface SlotSelection {
  courtId: CourtId;
  dateKey: string;
  startTime: string;
  duration: CourtDuration;
}

export interface BookingCustomer {
  fullName: string;
  phone: string;
  email: string;
  notes?: string;
}

export interface ConfirmedBooking extends SlotSelection {
  id: string;
  code: string;
  customer: BookingCustomer;
  racketCount: number;
  ballCount: number;
  total: number;
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateFromKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

function capitalize(value: string): string {
  return value.charAt(0).toLocaleUpperCase("el-GR") + value.slice(1);
}

export function createDateOptions(count = 14, now = new Date()): BookingDate[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    const weekday = capitalize(
      new Intl.DateTimeFormat("el-GR", { weekday: "short" })
        .format(date)
        .replaceAll(",", "")
        .replaceAll(".", ""),
    );
    const dayMonth = new Intl.DateTimeFormat("el-GR", {
      day: "numeric",
      month: "short",
    })
      .format(date)
      .replaceAll(",", "")
      .replaceAll(".", "");

    return {
      key: toDateKey(date),
      date,
      primaryLabel: index === 0 ? "Σήμερα" : index === 1 ? "Αύριο" : weekday,
      secondaryLabel: dayMonth,
      fullLabel: capitalize(
        new Intl.DateTimeFormat("el-GR", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(date),
      ),
    };
  });
}

export function formatLongDate(dateKey: string): string {
  return capitalize(
    new Intl.DateTimeFormat("el-GR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(dateFromKey(dateKey)),
  );
}

export function timeToMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function getStartTimes(duration: CourtDuration): string[] {
  const opening = timeToMinutes(OPERATING_HOURS.opensAt);
  const closing = timeToMinutes(OPERATING_HOURS.closesAt);
  const times: string[] = [];

  for (
    let start = opening;
    start + duration <= closing;
    start += OPERATING_HOURS.slotIntervalMinutes
  ) {
    times.push(minutesToTime(start));
  }

  return times;
}

export function getSlotPrice(startTime: string, duration: CourtDuration): number {
  const period =
    timeToMinutes(startTime) >= timeToMinutes(OPERATING_HOURS.eveningStartsAt)
      ? "evening"
      : "daytime";
  return PRICING_RULES[duration][period];
}

export function getEndTime(startTime: string, duration: CourtDuration): string {
  return minutesToTime(timeToMinutes(startTime) + duration);
}

export function formatTimeRange(startTime: string, duration: CourtDuration): string {
  return `${startTime} – ${getEndTime(startTime, duration)}`;
}

export function expandMockBookings(
  dates: BookingDate[],
  mocks: readonly MockBooking[] = MOCK_BOOKINGS,
): Booking[] {
  return mocks.flatMap((mock, index) => {
    const dateKey = dates[mock.dayOffset]?.key;
    return dateKey
      ? [
          {
            id: `mock-${index + 1}`,
            courtId: mock.courtId,
            dateKey,
            startTime: mock.startTime,
            duration: mock.duration,
          },
        ]
      : [];
  });
}

export function isCourtAvailable(
  courtId: CourtId,
  dateKey: string,
  startTime: string,
  duration: CourtDuration,
  bookings: readonly Booking[],
): boolean {
  const requestedStart = timeToMinutes(startTime);
  const requestedEnd = requestedStart + duration;

  if (
    requestedStart < timeToMinutes(OPERATING_HOURS.opensAt) ||
    requestedEnd > timeToMinutes(OPERATING_HOURS.closesAt)
  ) {
    return false;
  }

  return !bookings.some((booking) => {
    if (booking.courtId !== courtId || booking.dateKey !== dateKey) return false;
    const bookedStart = timeToMinutes(booking.startTime);
    const bookedEnd = bookedStart + booking.duration;
    return requestedStart < bookedEnd && requestedEnd > bookedStart;
  });
}

export function getAvailableCourtIds(
  dateKey: string,
  startTime: string,
  duration: CourtDuration,
  bookings: readonly Booking[],
): CourtId[] {
  return COURTS.filter((court) =>
    isCourtAvailable(court.id, dateKey, startTime, duration, bookings),
  ).map((court) => court.id);
}

export function getCourtAvailabilityCount(
  courtId: CourtId,
  dateKey: string,
  duration: CourtDuration,
  bookings: readonly Booking[],
): number {
  return getStartTimes(duration).filter((startTime) =>
    isCourtAvailable(courtId, dateKey, startTime, duration, bookings),
  ).length;
}

export function hasAvailability(
  dateKey: string,
  duration: CourtDuration,
  bookings: readonly Booking[],
): boolean {
  return getStartTimes(duration).some(
    (startTime) => getAvailableCourtIds(dateKey, startTime, duration, bookings).length > 0,
  );
}

export function calculateTotal(
  selection: Pick<SlotSelection, "startTime" | "duration">,
  racketCount: number,
  ballCount: number,
): number {
  return (
    getSlotPrice(selection.startTime, selection.duration) +
    racketCount * RENTAL_ADDONS.rackets.unitPrice +
    ballCount * RENTAL_ADDONS.balls.unitPrice
  );
}

export function normalizeGreekMobile(value: string): string {
  return value.replace(/[\s()-]/g, "");
}

export function isValidGreekMobile(value: string): boolean {
  return /^69\d{8}$/.test(normalizeGreekMobile(value));
}

export function generateBookingCode(): string {
  return `PXP-${Math.floor(1000 + Math.random() * 9000)}`;
}

function icsEscape(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\n", "\\n");
}

function icsLocal(dateKey: string, time: string): string {
  return `${dateKey.replaceAll("-", "")}T${time.replace(":", "")}00`;
}

export function buildCalendarFile(booking: ConfirmedBooking, courtName: string): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const description = `Κωδικός κράτησης: #${booking.code}. Πληρωμή στη γραμματεία πριν τον αγώνα.`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Padel XP//Online Κρατήσεις//EL",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${booking.id}@book.padelxp.gr`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Europe/Athens:${icsLocal(booking.dateKey, booking.startTime)}`,
    `DTEND;TZID=Europe/Athens:${icsLocal(booking.dateKey, getEndTime(booking.startTime, booking.duration))}`,
    `SUMMARY:${icsEscape(`Padel XP — ${courtName}`)}`,
    `LOCATION:${icsEscape("Elpida Resort, Σέρρες")}`,
    `DESCRIPTION:${icsEscape(description)}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadCalendarFile(booking: ConfirmedBooking, courtName: string): void {
  const blob = new Blob([buildCalendarFile(booking, courtName)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `padel-xp-${booking.code}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
