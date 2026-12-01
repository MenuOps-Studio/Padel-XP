import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ArrowLeft, Check, Moon, Sun } from "lucide-react";
import { useState } from "react";

import { Court3DThree } from "@/components/booking/Court3DThree";
import {
  COURTS,
  OPERATING_HOURS,
  type CourtDuration,
  type CourtFilter,
  type CourtId,
} from "@/data/clubConfig";
import {
  getCourtAvailabilityCount,
  timeToMinutes,
  type Booking,
  type SlotSelection,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

interface CourtMapProps {
  courtFilter: CourtFilter;
  selection: SlotSelection | null;
  dateKey: string;
  duration: CourtDuration;
  bookings: readonly Booking[];
  onCourtChange: (nextCourt: CourtFilter) => void;
}

export function CourtMap({
  courtFilter,
  selection,
  dateKey,
  duration,
  bookings,
  onCourtChange,
}: CourtMapProps) {
  const [manualLighting, setManualLighting] = useState<
    "auto" | "day" | "night"
  >("auto");

  const activeCourt =
    courtFilter === "all"
      ? null
      : (COURTS.find((c) => c.id === courtFilter) ?? null);

  const slotIsEvening = selection
    ? timeToMinutes(selection.startTime) >=
      timeToMinutes(OPERATING_HOURS.eveningStartsAt)
    : false;

  const isEvening =
    manualLighting === "auto" ? slotIsEvening : manualLighting === "night";

  function handleCourtClick(courtId: CourtId) {
    setManualLighting("auto");
    onCourtChange(courtId);
  }

  return (
    <section className="card-surface p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft font-display text-xs font-bold text-primary">
            1
          </span>
          <h2 className="font-display text-base font-bold tracking-tight text-brand-navy">
            {activeCourt ? `${activeCourt.name} — ${activeCourt.subtitle}` : "Επίλεξε Γήπεδο"}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {activeCourt ? (
            <>
              <button
                type="button"
                onClick={() => setManualLighting(isEvening ? "day" : "night")}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
              >
                {isEvening ? (
                  <>
                    <Sun className="size-3.5 text-amber-500" />
                    Ημέρα
                  </>
                ) : (
                  <>
                    <Moon className="size-3.5 text-primary" />
                    Βράδυ (LED)
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onCourtChange("all")}
                className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1.5 text-xs font-semibold text-brand-navy transition-colors hover:bg-secondary/80"
              >
                <ArrowLeft className="size-3.5" />
                Όλα τα Γήπεδα
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm">
              <Check className="size-3.5" />
              Όλα τα Γήπεδα
            </span>
          )}
        </div>
      </div>

      <LayoutGroup>
        <AnimatePresence mode="wait" initial={false}>
          {activeCourt ? (
            <motion.div
              key={`3d-${activeCourt.id}`}
              layoutId={`court-stage-${activeCourt.id}`}
              initial={{ opacity: 0.6, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <Court3DThree
                courtName={activeCourt.name}
                courtSubtitle={activeCourt.subtitle}
                availableCount={getCourtAvailabilityCount(
                  activeCourt.id,
                  dateKey,
                  duration,
                  bookings,
                )}
                isEvening={isEvening}
              />

              {/* Γρήγορη εναλλαγή στο άλλο γήπεδο χωρίς επιστροφή στην κάτοψη */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>Εμφανίζονται οι διαθέσιμες ώρες για το {activeCourt.name}.</span>
                <div className="flex items-center gap-1.5">
                  {COURTS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleCourtClick(c.id)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                        c.id === activeCourt.id
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-card text-foreground hover:bg-secondary",
                      )}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="2d-overview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <div className="rounded-2xl border-2 border-emerald-500/35 bg-emerald-50/60 p-3 sm:p-4">
                <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-12">
                  {COURTS.map((court) => {
                    const isSelected = selection?.courtId === court.id;
                    const freeCount = getCourtAvailabilityCount(
                      court.id,
                      dateKey,
                      duration,
                      bookings,
                    );

                    return (
                      <motion.button
                        key={court.id}
                        layoutId={`court-stage-${court.id}`}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleCourtClick(court.id)}
                        className={cn(
                          "group relative flex flex-col items-center rounded-xl p-1.5 text-left transition-shadow sm:col-span-5",
                          isSelected
                            ? "ring-4 ring-padel-yellow"
                            : "hover:ring-2 hover:ring-primary/40",
                        )}
                      >
                        {isSelected && (
                          <span className="absolute -right-1.5 -top-1.5 z-10 flex size-6 items-center justify-center rounded-full bg-padel-yellow text-brand-navy shadow-md">
                            <Check className="size-3.5" strokeWidth={3} />
                          </span>
                        )}

                        <div className="relative flex h-36 w-full flex-col items-center justify-center overflow-hidden rounded-lg border-[5px] border-slate-900 bg-primary shadow-sm sm:h-40">
                          <div className="pointer-events-none absolute inset-2 border border-white/80">
                            <div className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-white/90" />
                            <div className="absolute inset-y-0 left-1/2 w-[1px] -translate-x-1/2 bg-white/50" />
                          </div>
                          <span className="relative z-10 font-display text-xs font-extrabold tracking-wide text-white">
                            {court.name.toUpperCase()}
                          </span>
                          <span className="relative z-10 text-[10px] font-semibold uppercase tracking-wider text-white/85">
                            {court.subtitle}
                          </span>
                          <span className="relative z-10 mt-2 rounded-full bg-slate-950/45 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                            {freeCount} διαθέσιμες ώρες
                          </span>
                        </div>

                        <span className="mt-2 text-xs font-bold text-brand-navy">
                          {court.name} — {court.subtitle}
                        </span>
                      </motion.button>
                    );
                  })}

                  {/* Γραμματεία */}
                  <div className="hidden flex-col items-center justify-center rounded-xl border border-dashed border-emerald-600/35 bg-white/70 px-2 py-3 text-center sm:col-span-2 sm:flex">
                    <span className="text-[10px] font-bold text-brand-navy">
                      Γραμματεία
                    </span>
                    <div className="mt-2 h-14 w-9 rounded-md border border-slate-300 bg-slate-100/90 shadow-inner" />
                  </div>
                </div>
              </div>

              <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
                Πάτησε σε ένα γήπεδο για να ανοίξει σε 360° 3D προβολή και να δεις τις ώρες του.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </LayoutGroup>
    </section>
  );
}