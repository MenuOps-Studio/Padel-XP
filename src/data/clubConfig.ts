export type CourtId = "court-1" | "court-2";
export type CourtDuration = 60 | 90;
export type CourtFilter = CourtId | "all";

export interface Court {
  id: CourtId;
  name: string;
  subtitle: "Central" | "Resort";
  shortLabel: string;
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

export type PricingRules = Record<
  CourtDuration,
  { daytime: number; evening: number }
>;

export const PRICING_RULES: PricingRules = {
  60: { daytime: 24, evening: 28 },
  90: { daytime: 32, evening: 38 },
};

export function applyPricingRules(next: PricingRules): void {
  PRICING_RULES[60].daytime = next[60].daytime;
  PRICING_RULES[60].evening = next[60].evening;
  PRICING_RULES[90].daytime = next[90].daytime;
  PRICING_RULES[90].evening = next[90].evening;
}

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