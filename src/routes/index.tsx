import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { BookingHeader } from "@/components/booking/BookingHeader";
import { BookingPanel } from "@/components/booking/BookingPanel";
import { CourtMap } from "@/components/booking/CourtMap";
import { DateDurationPicker } from "@/components/booking/DateDurationPicker";
import { MobileCheckout } from "@/components/booking/MobileCheckout";
import { TimeSlotGrid } from "@/components/booking/TimeSlotGrid";
import type { CourtDuration, CourtFilter, CourtId } from "@/data/mockData";
import {
  createDateOptions,
  expandMockBookings,
  toDateKey,
  type Booking,
  type ConfirmedBooking,
  type SlotSelection,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Online Κρατήσεις | Padel XP" },
      {
        name: "description",
        content:
          "Δες τη διαθεσιμότητα, επίλεξε γήπεδο και ώρα και κλείσε τον επόμενο αγώνα σου στο Padel XP, Elpida Resort Σέρρες.",
      },
      { property: "og:title", content: "Online Κρατήσεις | Padel XP" },
      {
        property: "og:description",
        content: "Κράτηση γηπέδου padel σε λιγότερο από 30 δευτερόλεπτα, χωρίς λογαριασμό.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const dates = useMemo(() => createDateOptions(14), []);
  const initialDateKey = dates[0]?.key ?? toDateKey(new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(initialDateKey);
  const [duration, setDuration] = useState<CourtDuration>(60);
  const [courtFilter, setCourtFilter] = useState<CourtFilter>("all");
  const [selection, setSelection] = useState<SlotSelection | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);
  const [bookings, setBookings] = useState<Booking[]>(() => expandMockBookings(dates));

  function changeDate(dateKey: string) {
    setSelectedDateKey(dateKey);
    setSelection(null);
  }

  function changeDuration(nextDuration: CourtDuration) {
    setDuration(nextDuration);
    setSelection(null);
  }

  function changeCourt(nextCourt: CourtFilter) {
    setCourtFilter(nextCourt);
    setSelection(null);
  }

  function selectSlot(courtId: CourtId, startTime: string) {
    setConfirmed(null);
    setSelection({ courtId, dateKey: selectedDateKey, startTime, duration });
  }

  function confirmBooking(booking: ConfirmedBooking) {
    setBookings((current) => [...current, booking]);
    setConfirmed(booking);
    setSelection(null);
  }

  function newBooking() {
    setConfirmed(null);
    setSelection(null);
    setCourtFilter("all");
  }

  return (
    <div className="min-h-screen bg-background">
      <BookingHeader />
      <main
        className={cn(
          "mx-auto max-w-6xl px-4 py-5 sm:py-6",
          selection && !confirmed && "pb-28 lg:pb-6",
        )}
      >
        <DateDurationPicker
          dates={dates}
          selectedDateKey={selectedDateKey}
          duration={duration}
          bookings={bookings}
          onDateChange={changeDate}
          onDurationChange={changeDuration}
        />

        <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <CourtMap
              courtFilter={courtFilter}
              selection={selection}
              dateKey={selectedDateKey}
              duration={duration}
              bookings={bookings}
              onCourtChange={changeCourt}
            />
            <TimeSlotGrid
              dateKey={selectedDateKey}
              duration={duration}
              courtFilter={courtFilter}
              bookings={bookings}
              selection={selection}
              onSelect={selectSlot}
            />
          </div>

          <aside className="hidden lg:sticky lg:top-20 lg:col-span-5 lg:block" aria-label="Σύνοψη και ολοκλήρωση κράτησης">
            <BookingPanel
              selection={selection}
              confirmed={confirmed}
              bookings={bookings}
              onConfirm={confirmBooking}
              onChangeSelection={() => setSelection(null)}
              onNewBooking={newBooking}
            />
          </aside>
        </div>
      </main>

      <footer className={cn("px-4 py-6 text-center", selection && !confirmed && "pb-28 lg:pb-6")}>
        <p className="text-[11px] text-muted-foreground sm:text-xs">
          Padel XP • Elpida Resort, Σέρρες • Ώρες λειτουργίας 09:00 – 23:00
        </p>
      </footer>

      <MobileCheckout
        selection={selection}
        confirmed={confirmed}
        bookings={bookings}
        onConfirm={confirmBooking}
        onChangeSelection={() => setSelection(null)}
        onNewBooking={newBooking}
      />
    </div>
  );
}
