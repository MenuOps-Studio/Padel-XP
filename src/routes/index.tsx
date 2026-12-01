import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";

import { BookingHeader } from "@/components/booking/BookingHeader";
import { BookingPanel } from "@/components/booking/BookingPanel";
import { CourtMap } from "@/components/booking/CourtMap";
import { DateDurationPicker } from "@/components/booking/DateDurationPicker";
import { MobileCheckout } from "@/components/booking/MobileCheckout";
import { TimeSlotGrid } from "@/components/booking/TimeSlotGrid";
import {
  applyPricingRules,
  type CourtDuration,
  type CourtFilter,
  type CourtId,
} from "@/data/clubConfig";
import {
  createDateOptions,
  toDateKey,
  type Booking,
  type ConfirmedBooking,
  type SlotSelection,
} from "@/lib/booking";
import {
  createBooking,
  fetchBusySlots,
  fetchCourtPricing,
  SlotAlreadyBookedError,
} from "@/lib/bookingsApi";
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
  const lastDateKey = dates[dates.length - 1]?.key ?? initialDateKey;

  const [selectedDateKey, setSelectedDateKey] = useState(initialDateKey);
  const [duration, setDuration] = useState<CourtDuration>(60);
  const [courtFilter, setCourtFilter] = useState<CourtFilter>("all");
  const [selection, setSelection] = useState<SlotSelection | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
  try {
    setErrorMessage(null);
    const [liveSlots, livePricing] = await Promise.all([
      fetchBusySlots(initialDateKey, lastDateKey),
      fetchCourtPricing(),
    ]);
    if (livePricing) {
      applyPricingRules(livePricing);
      setPricingVersion((v) => v + 1);
    }
    setBookings(liveSlots);
  } catch (err) {
    setErrorMessage(
      err instanceof Error
        ? err.message
        : "Πρόβλημα σύνδεσης με το σύστημα κρατήσεων.",
    );
  } finally {
    setIsLoading(false);
  }
}, [initialDateKey, lastDateKey]);

  const [, setPricingVersion] = useState(0);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  function changeDate(dateKey: string) {
    setSelectedDateKey(dateKey);
    setSelection(null);
    setErrorMessage(null);
  }

  function changeDuration(nextDuration: CourtDuration) {
    setDuration(nextDuration);
    setSelection(null);
    setErrorMessage(null);
  }

  function changeCourt(nextCourt: CourtFilter) {
    setCourtFilter(nextCourt);
    setSelection(null);
    setErrorMessage(null);
  }

  function selectSlot(courtId: CourtId, startTime: string) {
    setConfirmed(null);
    setErrorMessage(null);
    setSelection({ courtId, dateKey: selectedDateKey, startTime, duration });
  }

  async function confirmBooking(booking: ConfirmedBooking) {
    try {
      setErrorMessage(null);
      await createBooking(booking);
      setBookings((current) => [...current, booking]);
      setConfirmed(booking);
      setSelection(null);
    } catch (err) {
      if (err instanceof SlotAlreadyBookedError) {
        setErrorMessage(err.message);
        setSelection(null);
        await loadBookings();
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Κάτι πήγε στραβά. Δοκίμασε ξανά.",
        );
      }
    }
  }

  function newBooking() {
    setConfirmed(null);
    setSelection(null);
    setCourtFilter("all");
    void loadBookings();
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
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs underline underline-offset-2"
            >
              Κλείσιμο
            </button>
          </div>
        )}

        <DateDurationPicker
          dates={dates}
          selectedDateKey={selectedDateKey}
          duration={duration}
          bookings={bookings}
          onDateChange={changeDate}
          onDurationChange={changeDuration}
        />

        <div
          className={cn(
            "mt-5 grid grid-cols-1 items-start gap-5 transition-opacity lg:grid-cols-12",
            isLoading && "pointer-events-none opacity-60",
          )}
        >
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

          <aside
            className="hidden lg:sticky lg:top-20 lg:col-span-5 lg:block"
            aria-label="Σύνοψη και ολοκλήρωση κράτησης"
          >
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

      <footer
        className={cn(
          "px-4 py-6 text-center",
          selection && !confirmed && "pb-28 lg:pb-6",
        )}
      >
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