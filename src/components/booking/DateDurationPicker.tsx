import { motion } from "framer-motion";

import { cn } from "@/lib/utils";
import { hasAvailability, type Booking, type BookingDate } from "@/lib/booking";
import type { CourtDuration } from "@/data/clubConfig";

interface DateDurationPickerProps {
  dates: BookingDate[];
  selectedDateKey: string;
  duration: CourtDuration;
  bookings: readonly Booking[];
  onDateChange: (dateKey: string) => void;
  onDurationChange: (duration: CourtDuration) => void;
}

export function DateDurationPicker({
  dates,
  selectedDateKey,
  duration,
  bookings,
  onDateChange,
  onDurationChange,
}: DateDurationPickerProps) {
  return (
    <section className="card-surface p-3 sm:p-4" aria-label="Επιλογή ημερομηνίας και διάρκειας">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
        <div className="no-scrollbar min-w-0 flex-1 overflow-x-auto pb-1">
          <div className="flex min-w-max gap-1.5" role="group" aria-label="Ημερομηνία αγώνα">
            {dates.map((date) => {
              const active = date.key === selectedDateKey;
              const available = hasAvailability(date.key, duration, bookings);
              return (
                <button
                  key={date.key}
                  type="button"
                  onClick={() => onDateChange(date.key)}
                  className={cn(
                    "relative flex h-[4.25rem] w-[4.65rem] cursor-pointer flex-col items-center justify-center rounded-xl px-2 transition-colors",
                    active ? "text-primary-foreground" : "text-foreground hover:bg-secondary",
                  )}
                  aria-pressed={active}
                  aria-label={`${date.fullLabel}. ${available ? "Υπάρχουν διαθέσιμες ώρες" : "Δεν υπάρχουν διαθέσιμες ώρες"}`}
                >
                  {active ? (
                    <motion.span
                      layoutId="active-date"
                      className="absolute inset-0 rounded-xl bg-primary shadow-card"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  ) : null}
                  <span className="relative z-10 text-xs font-semibold">{date.primaryLabel}</span>
                  <span
                    className={cn(
                      "relative z-10 mt-1 text-[11px]",
                      active ? "text-primary-foreground/80" : "text-muted-foreground",
                    )}
                  >
                    {date.secondaryLabel}
                  </span>
                  <span
                    className={cn(
                      "relative z-10 mt-1.5 size-1.5 rounded-full",
                      active ? "bg-padel-yellow" : available ? "bg-success" : "bg-border",
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="shrink-0 border-t border-border pt-4 xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
          <div
            className="relative mx-auto flex w-fit rounded-xl bg-secondary p-1"
            role="group"
            aria-label="Διάρκεια κράτησης"
          >
            {([60, 90] as const).map((option) => {
              const active = option === duration;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onDurationChange(option)}
                  className={cn(
                    "relative h-10 min-w-[7.25rem] cursor-pointer rounded-lg px-3 text-sm font-semibold transition-colors",
                    active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-pressed={active}
                >
                  {active ? (
                    <motion.span
                      layoutId="active-duration"
                      className="absolute inset-0 rounded-lg bg-primary shadow-card"
                      transition={{ type: "spring", stiffness: 430, damping: 34 }}
                    />
                  ) : null}
                  <span className="relative z-10">{option} λεπτά</span>
                  {option === 90 ? (
                    <span className="absolute -right-1 -top-5 z-20 rounded-full bg-padel-yellow px-2 py-0.5 text-[9px] font-bold text-padel-yellow-foreground shadow-card">
                      Δημοφιλές
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
