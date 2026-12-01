export type CourtId = "court-1" | "court-2";
export type CourtDuration = 60 | 90;
export type CourtFilter = CourtId | "all";

export interface Court {
  id: CourtId;
  name: string;
  subtitle: "Central" | "Resort";
  shortLabel: string;
}

export interface MockBooking {
  dayOffset: number;
  courtId: CourtId;
  startTime: string;
  duration: CourtDuration;
}

export const COURTS: readonly Court[] = [
  { id: "court-1", name: "Γήπεδο 1", subtitle: "Central", shortLabel: "Γ1" },
  { id: "court-2", name: "Γήπεδο 2", subtitle: "Resort", shortLabel: "Γ2" },
];

export const OPERATING_HOURS = {
  opensAt: "09:00",
  closesAt: "23:00",
  slotIntervalMinutes: 60,
  eveningStartsAt: "17:00",
} as const;

export const PRICING_RULES: Record<
  CourtDuration,
  { daytime: number; evening: number }
> = {
  60: { daytime: 24, evening: 28 },
  90: { daytime: 12, evening: 12 },
};

export const RENTAL_ADDONS = {
  rackets: { unitPrice: 3, maximum: 4 },
  balls: { unitPrice: 6, maximum: 2 },
} as const;

export const VENUE = {
  name: "Elpida Resort",
  city: "Σέρρες",
  address: "Elpida Resort, Σέρρες",
  phoneDisplay: "697 476 7466",
  phoneHref: "tel:+306974767466",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Elpida%20Resort%20Serres%20Greece",
} as const;

export const MOCK_BOOKINGS: readonly MockBooking[] = [
  { dayOffset: 0, courtId: "court-1", startTime: "10:00", duration: 60 },
  { dayOffset: 0, courtId: "court-2", startTime: "12:00", duration: 90 },
  { dayOffset: 0, courtId: "court-1", startTime: "18:00", duration: 90 },
  { dayOffset: 0, courtId: "court-2", startTime: "20:00", duration: 60 },
  { dayOffset: 1, courtId: "court-1", startTime: "09:00", duration: 90 },
  { dayOffset: 1, courtId: "court-2", startTime: "17:00", duration: 60 },
  { dayOffset: 1, courtId: "court-1", startTime: "19:00", duration: 60 },
  { dayOffset: 1, courtId: "court-2", startTime: "21:00", duration: 90 },
  { dayOffset: 2, courtId: "court-2", startTime: "11:00", duration: 60 },
  { dayOffset: 2, courtId: "court-1", startTime: "16:00", duration: 90 },
  { dayOffset: 2, courtId: "court-2", startTime: "19:00", duration: 90 },
  { dayOffset: 3, courtId: "court-1", startTime: "13:00", duration: 60 },
  { dayOffset: 3, courtId: "court-2", startTime: "18:00", duration: 60 },
  { dayOffset: 4, courtId: "court-1", startTime: "09:00", duration: 60 },
  { dayOffset: 4, courtId: "court-2", startTime: "15:00", duration: 90 },
  { dayOffset: 4, courtId: "court-1", startTime: "20:00", duration: 90 },
  { dayOffset: 5, courtId: "court-2", startTime: "10:00", duration: 90 },
  { dayOffset: 5, courtId: "court-1", startTime: "17:00", duration: 60 },
  { dayOffset: 5, courtId: "court-2", startTime: "19:00", duration: 60 },
  { dayOffset: 6, courtId: "court-1", startTime: "12:00", duration: 90 },
  { dayOffset: 6, courtId: "court-2", startTime: "16:00", duration: 60 },
  { dayOffset: 6, courtId: "court-1", startTime: "21:00", duration: 60 },
  { dayOffset: 7, courtId: "court-2", startTime: "09:00", duration: 60 },
  { dayOffset: 7, courtId: "court-1", startTime: "18:00", duration: 90 },
  { dayOffset: 8, courtId: "court-1", startTime: "11:00", duration: 60 },
  { dayOffset: 8, courtId: "court-2", startTime: "20:00", duration: 90 },
  { dayOffset: 9, courtId: "court-2", startTime: "14:00", duration: 90 },
  { dayOffset: 9, courtId: "court-1", startTime: "19:00", duration: 60 },
  { dayOffset: 10, courtId: "court-1", startTime: "10:00", duration: 90 },
  { dayOffset: 10, courtId: "court-2", startTime: "17:00", duration: 60 },
  { dayOffset: 11, courtId: "court-2", startTime: "12:00", duration: 60 },
  { dayOffset: 11, courtId: "court-1", startTime: "20:00", duration: 60 },
  { dayOffset: 12, courtId: "court-1", startTime: "15:00", duration: 90 },
  { dayOffset: 12, courtId: "court-2", startTime: "18:00", duration: 90 },
  { dayOffset: 13, courtId: "court-2", startTime: "09:00", duration: 90 },
  { dayOffset: 13, courtId: "court-1", startTime: "17:00", duration: 60 },
];
