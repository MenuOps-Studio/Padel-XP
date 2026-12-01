import type { CourtId, PricingRules } from "@/data/clubConfig";
import {
  getEndTime,
  normalizeGreekMobile,
  timeToMinutes,
  type Booking,
  type ConfirmedBooking,
} from "@/lib/booking";
import { supabase } from "@/lib/supabase";

const COURT_TO_DB_ID: Record<CourtId, number> = {
  "court-1": 1,
  "court-2": 2,
};

const DB_ID_TO_COURT: Record<number, CourtId> = {
  1: "court-1",
  2: "court-2",
};

interface BusySlotRow {
  booking_date: string;
  court_id: number;
  start_time: string;
  end_time: string;
  slot_type: "booking" | "blocked";
}

interface CourtPricingRow {
  price_day_60: number | string;
  price_day_90: number | string;
  price_evening_60: number | string;
  price_evening_90: number | string;
}

export async function fetchCourtPricing(): Promise<PricingRules | null> {
  const { data, error } = await supabase
    .from("courts")
    .select("price_day_60, price_day_90, price_evening_60, price_evening_90")
    .eq("is_active", true)
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    console.error("Supabase pricing fetch error:", error);
    return null;
  }

  const row = data as CourtPricingRow;

  return {
    60: {
      daytime: Number(row.price_day_60),
      evening: Number(row.price_evening_60),
    },
    90: {
      daytime: Number(row.price_day_90),
      evening: Number(row.price_evening_90),
    },
  };
}

export async function fetchBusySlots(
  startDate: string,
  endDate: string,
): Promise<Booking[]> {
  const { data, error } = await supabase.rpc("get_busy_slots_range", {
    p_start_date: startDate,
    p_end_date: endDate,
  });

  if (error) {
    throw new Error(`Αποτυχία φόρτωσης διαθεσιμότητας: ${error.message}`);
  }

  return ((data as BusySlotRow[] | null) ?? []).flatMap((row, index) => {
    const courtId = DB_ID_TO_COURT[row.court_id];
    if (!courtId) return [];

    const startTime = row.start_time.slice(0, 5);
    const endTime = row.end_time.slice(0, 5);
    const duration = timeToMinutes(endTime) - timeToMinutes(startTime);

    if (duration <= 0) return [];

    return [
      {
        id: `${row.slot_type}-${row.booking_date}-${row.court_id}-${startTime}-${index}`,
        courtId,
        dateKey: row.booking_date,
        startTime,
        duration,
      },
    ];
  });
}

export class SlotAlreadyBookedError extends Error {
  constructor() {
    super(
      "Η συγκεκριμένη ώρα μόλις κλείστηκε από άλλον παίκτη. Επίλεξε μια άλλη διαθέσιμη ώρα.",
    );
    this.name = "SlotAlreadyBookedError";
  }
}

export async function createBooking(booking: ConfirmedBooking): Promise<void> {
  const courtDbId = COURT_TO_DB_ID[booking.courtId];
  const endTime = getEndTime(booking.startTime, booking.duration);

  const { error } = await supabase.from("bookings").insert({
    booking_code: booking.code,
    court_id: courtDbId,
    booking_date: booking.dateKey,
    start_time: booking.startTime,
    end_time: endTime,
    duration_minutes: booking.duration,
    customer_name: booking.customer.fullName.trim(),
    customer_phone: normalizeGreekMobile(booking.customer.phone),
    customer_email: booking.customer.email.trim().toLowerCase(),
    notes: booking.customer.notes?.trim() || null,
    rackets_count: booking.racketCount,
    balls_count: booking.ballCount,
    total_price: booking.total,
    status: "confirmed",
    source: "online",
  });

  if (error) {
    console.error("Supabase insert error:", error);
    if (error.code === "23P01") {
      throw new SlotAlreadyBookedError();
    }
    throw new Error(
      "Δεν ήταν δυνατή η ολοκλήρωση της κράτησης. Δοκίμασε ξανά σε λίγο.",
    );
  }
}