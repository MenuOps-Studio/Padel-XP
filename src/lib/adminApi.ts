import type { CourtDuration, CourtId } from "@/data/clubConfig";
import {
  generateBookingCode,
  getEndTime,
  normalizeGreekMobile,
} from "@/lib/booking";
import { SlotAlreadyBookedError } from "@/lib/bookingsApi";
import { supabase } from "@/lib/supabase";

const COURT_TO_DB_ID: Record<CourtId, number> = {
  "court-1": 1,
  "court-2": 2,
};

const DB_ID_TO_COURT: Record<number, CourtId> = {
  1: "court-1",
  2: "court-2",
};

export interface AdminBooking {
  id: string;
  bookingCode: string;
  courtId: CourtId;
  bookingDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string | null;
  racketsCount: number;
  ballsCount: number;
  totalPrice: number;
  status: "confirmed" | "cancelled";
  source: "online" | "phone";
}

export interface AdminBlockedSlot {
  id: string;
  courtId: CourtId | null;
  blockDate: string;
  startTime: string;
  endTime: string;
  reason: string | null;
}

export interface AdminCustomer {
  phone: string;
  name: string;
  email: string;
  bookingsCount: number;
  totalSpent: number;
  lastBookingDate: string;
}

export async function fetchAdminDayData(dateKey: string): Promise<{
  bookings: AdminBooking[];
  blockedSlots: AdminBlockedSlot[];
}> {
  const [bookingsRes, blockedRes] = await Promise.all([
    supabase
      .from("bookings")
      .select("*")
      .eq("booking_date", dateKey)
      .order("start_time", { ascending: true }),
    supabase
      .from("blocked_slots")
      .select("*")
      .eq("block_date", dateKey)
      .order("start_time", { ascending: true }),
  ]);

  if (bookingsRes.error) {
    throw new Error(`Σφάλμα φόρτωσης κρατήσεων: ${bookingsRes.error.message}`);
  }
  if (blockedRes.error) {
    throw new Error(
      `Σφάλμα φόρτωσης μπλοκαρισμάτων: ${blockedRes.error.message}`,
    );
  }

  const bookings: AdminBooking[] = (bookingsRes.data ?? []).flatMap((row) => {
    const courtId = DB_ID_TO_COURT[row.court_id as number];
    if (!courtId) return [];

    return [
      {
        id: String(row.id),
        bookingCode: String(row.booking_code),
        courtId,
        bookingDate: String(row.booking_date),
        startTime: String(row.start_time).slice(0, 5),
        endTime: String(row.end_time).slice(0, 5),
        durationMinutes: Number(row.duration_minutes),
        customerName: String(row.customer_name),
        customerPhone: String(row.customer_phone),
        customerEmail: String(row.customer_email ?? ""),
        notes: row.notes ? String(row.notes) : null,
        racketsCount: Number(row.rackets_count ?? 0),
        ballsCount: Number(row.balls_count ?? 0),
        totalPrice: Number(row.total_price),
        status: row.status === "cancelled" ? "cancelled" : "confirmed",
        source: row.source === "phone" ? "phone" : "online",
      },
    ];
  });

  const blockedSlots: AdminBlockedSlot[] = (blockedRes.data ?? []).map(
    (row) => ({
      id: String(row.id),
      courtId:
        row.court_id === null
          ? null
          : (DB_ID_TO_COURT[row.court_id as number] ?? null),
      blockDate: String(row.block_date),
      startTime: String(row.start_time).slice(0, 5),
      endTime: String(row.end_time).slice(0, 5),
      reason: row.reason ? String(row.reason) : null,
    }),
  );

  return { bookings, blockedSlots };
}

export async function createPhoneBooking(input: {
  courtId: CourtId;
  dateKey: string;
  startTime: string;
  duration: CourtDuration;
  customerName: string;
  customerPhone: string;
  notes?: string;
  totalPrice: number;
}): Promise<void> {
  const { error } = await supabase.from("bookings").insert({
    booking_code: generateBookingCode(),
    court_id: COURT_TO_DB_ID[input.courtId],
    booking_date: input.dateKey,
    start_time: input.startTime,
    end_time: getEndTime(input.startTime, input.duration),
    duration_minutes: input.duration,
    customer_name: input.customerName.trim(),
    customer_phone: normalizeGreekMobile(input.customerPhone),
    customer_email: "",
    notes: input.notes?.trim() || null,
    rackets_count: 0,
    balls_count: 0,
    total_price: input.totalPrice,
    status: "confirmed",
    source: "phone",
  });

  if (error) {
    if (error.code === "23P01") {
      throw new SlotAlreadyBookedError();
    }
    throw new Error(`Αποτυχία καταχώρησης: ${error.message}`);
  }
}

export async function cancelAdminBooking(bookingId: string): Promise<void> {
  const { error } = await supabase
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", bookingId);

  if (error) {
    throw new Error(`Αποτυχία ακύρωσης: ${error.message}`);
  }
}

export async function createBlockedSlot(input: {
  courtId: CourtId | "all";
  dateKey: string;
  startTime: string;
  endTime: string;
  reason?: string;
}): Promise<void> {
  const { error } = await supabase.from("blocked_slots").insert({
    court_id: input.courtId === "all" ? null : COURT_TO_DB_ID[input.courtId],
    block_date: input.dateKey,
    start_time: input.startTime,
    end_time: input.endTime,
    reason: input.reason?.trim() || null,
  });

  if (error) {
    throw new Error(`Αποτυχία μπλοκαρίσματος: ${error.message}`);
  }
}

export async function deleteBlockedSlot(blockId: string): Promise<void> {
  const { error } = await supabase
    .from("blocked_slots")
    .delete()
    .eq("id", blockId);

  if (error) {
    throw new Error(`Αποτυχία αφαίρεσης μπλοκαρίσματος: ${error.message}`);
  }
}

export async function fetchAdminMonthBookings(
  monthKey: string,
): Promise<AdminBooking[]> {
  const [yearStr, monthStr] = monthKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const lastDay = new Date(year, month, 0).getDate();

  const startDate = `${monthKey}-01`;
  const endDate = `${monthKey}-${String(lastDay).padStart(2, "0")}`;

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .gte("booking_date", startDate)
    .lte("booking_date", endDate)
    .order("booking_date", { ascending: true });

  if (error) {
    throw new Error(`Σφάλμα φόρτωσης μηνιαίων στοιχείων: ${error.message}`);
  }

  return (data ?? []).flatMap((row) => {
    const courtId = DB_ID_TO_COURT[row.court_id as number];
    if (!courtId) return [];

    return [
      {
        id: String(row.id),
        bookingCode: String(row.booking_code),
        courtId,
        bookingDate: String(row.booking_date),
        startTime: String(row.start_time).slice(0, 5),
        endTime: String(row.end_time).slice(0, 5),
        durationMinutes: Number(row.duration_minutes),
        customerName: String(row.customer_name),
        customerPhone: String(row.customer_phone),
        customerEmail: String(row.customer_email ?? ""),
        notes: row.notes ? String(row.notes) : null,
        racketsCount: Number(row.rackets_count ?? 0),
        ballsCount: Number(row.balls_count ?? 0),
        totalPrice: Number(row.total_price),
        status: row.status === "cancelled" ? "cancelled" : "confirmed",
        source: row.source === "phone" ? "phone" : "online",
      },
    ];
  });
}

export async function fetchAdminCustomers(): Promise<AdminCustomer[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select(
      "customer_name, customer_phone, customer_email, booking_date, total_price",
    )
    .eq("status", "confirmed")
    .order("booking_date", { ascending: false });

  if (error) {
    throw new Error(`Σφάλμα φόρτωσης πελατολογίου: ${error.message}`);
  }

  const byPhone = new Map<string, AdminCustomer>();

  for (const row of data ?? []) {
    const phone = normalizeGreekMobile(String(row.customer_phone ?? ""));
    const name = String(row.customer_name ?? "").trim();
    const email = String(row.customer_email ?? "").trim();
    const bookingDate = String(row.booking_date ?? "");
    const price = Number(row.total_price ?? 0);

    const key = phone || email || name;
    if (!key) continue;

    const existing = byPhone.get(key);
    if (!existing) {
      byPhone.set(key, {
        phone: phone || "—",
        name: name || "Χωρίς όνομα",
        email,
        bookingsCount: 1,
        totalSpent: price,
        lastBookingDate: bookingDate,
      });
    } else {
      existing.bookingsCount += 1;
      existing.totalSpent += price;
      if (!existing.email && email) {
        existing.email = email;
      }
      if (bookingDate > existing.lastBookingDate) {
        existing.lastBookingDate = bookingDate;
        if (name) existing.name = name;
      }
    }
  }

  return Array.from(byPhone.values()).sort(
    (a, b) =>
      b.bookingsCount - a.bookingsCount ||
      b.lastBookingDate.localeCompare(a.lastBookingDate),
  );
}