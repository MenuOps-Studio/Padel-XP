import { AnimatePresence, motion } from "framer-motion";
import { Check, Zap } from "lucide-react";

import { COURTS, type CourtDuration, type CourtFilter, type CourtId } from "@/data/clubConfig";
import {
  getAvailableCourtIds,
  getSlotPrice,
  getStartTimes,
  type Booking,
  type SlotSelection,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

interface TimeSlotGridProps {
  dateKey: string;
  duration: CourtDuration;
  courtFilter: CourtFilter;
  bookings: readonly Booking[];
  selection: SlotSelection | null;
  onSelect: (courtId: CourtId, startTime: string) => void;
}

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.025 } },
};

const slotVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
};

export function TimeSlotGrid({
  dateKey,
  duration,
  courtFilter,
  bookings,
  selection,
  onSelect,
}: TimeSlotGridProps) {
  const startTimes = getStartTimes(duration);

  return (
    <section className="card-surface overflow-hidden" aria-labelledby="time-selection-title">
      <div className="border-b border-border px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft font-display text-xs font-bold text-primary">
              2
            </span>
            <h2 id="time-selection-title" className="font-display text-base font-bold tracking-tight text-brand-navy">
              Επίλεξε Ώρα
            </h2>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-medium text-muted-foreground sm:text-xs">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full border border-border bg-card" />
              Διαθέσιμο
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary" />
              Επιλεγμένο
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-muted" />
              Κλεισμένο
            </span>
          </div>
        </div>
        <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-padel-yellow/20 px-2.5 py-1.5 text-[11px] font-medium text-padel-yellow-foreground">
          <Zap className="size-3.5" />
          Μετά τις 17:00 περιλαμβάνεται φωτισμός LED
        </div>
      </div>

      <div className="p-3 sm:p-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${dateKey}-${duration}-${courtFilter}`}
            variants={containerVariants}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, y: -4 }}
            className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5"
          >
            {startTimes.map((startTime) => {
              const availableCourts = getAvailableCourtIds(dateKey, startTime, duration, bookings).filter(
                (courtId) => courtFilter === "all" || courtFilter === courtId,
              );
              const available = availableCourts.length > 0;
              const selected =
                selection?.dateKey === dateKey &&
                selection.startTime === startTime &&
                selection.duration === duration &&
                availableCourts.includes(selection.courtId);
              const price = getSlotPrice(startTime, duration);
              const courtNames = availableCourts
                .map((courtId) => COURTS.find((court) => court.id === courtId)?.name)
                .filter(Boolean)
                .join(" ή ");

              return (
                <motion.div key={startTime} variants={slotVariants}>
                  <button
                    type="button"
                    disabled={!available}
                    onClick={() => {
                      const courtId = availableCourts[0];
                      if (courtId) onSelect(courtId, startTime);
                    }}
                    className={cn(
                      "relative flex min-h-[4.75rem] w-full cursor-pointer flex-col items-center justify-center rounded-xl border px-1.5 py-2 transition-all duration-200",
                      selected
                        ? "border-primary bg-primary text-primary-foreground shadow-selected"
                        : available
                          ? "border-border bg-card text-foreground hover:-translate-y-0.5 hover:border-primary hover:shadow-card"
                          : "cursor-not-allowed border-transparent bg-muted text-muted-foreground/65",
                    )}
                    aria-pressed={selected}
                    aria-label={
                      available
                        ? `${startTime}, ${duration} λεπτά, ${price} ευρώ. Διαθέσιμο: ${courtNames}`
                        : `${startTime}, κλεισμένο`
                    }
                  >
                    {selected ? (
                      <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-padel-yellow text-padel-yellow-foreground shadow-card">
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "font-display text-sm font-bold sm:text-base",
                        !available && "line-through",
                      )}
                    >
                      {startTime}
                    </span>
                    {available ? (
                      <>
                        <span className={cn("mt-0.5 text-[11px]", selected ? "text-primary-foreground/80" : "text-muted-foreground")}>
                          {price}€
                        </span>
                        <span className={cn("mt-1 text-[9px] font-semibold", selected ? "text-padel-yellow" : "text-primary")}>
                          {courtFilter === "all"
                            ? availableCourts
                                .map((courtId) => COURTS.find((court) => court.id === courtId)?.shortLabel)
                                .join(" · ")
                            : `${duration}′`}
                        </span>
                      </>
                    ) : (
                      <span className="mt-1 text-[9px] font-medium">Κλεισμένο</span>
                    )}
                  </button>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
