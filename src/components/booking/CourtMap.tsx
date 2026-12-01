import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { COURTS, type Court, type CourtDuration, type CourtFilter, type CourtId } from "@/data/mockData";
import { getCourtAvailabilityCount, type Booking, type SlotSelection } from "@/lib/booking";

interface CourtMapProps {
  courtFilter: CourtFilter;
  selection: SlotSelection | null;
  dateKey: string;
  duration: CourtDuration;
  bookings: readonly Booking[];
  onCourtChange: (court: CourtFilter) => void;
}

interface CourtDiagramProps {
  court: Court;
  x: number;
  selected: boolean;
  availabilityCount: number;
  onSelect: () => void;
  onHover: (hovered: boolean) => void;
}

function CourtDiagram({
  court,
  x,
  selected,
  availabilityCount,
  onSelect,
  onHover,
}: CourtDiagramProps) {
  const number = court.id === "court-1" ? "1" : "2";
  const availabilityLabel = `${availabilityCount} ${
    availabilityCount === 1 ? "διαθέσιμη ώρα" : "διαθέσιμες ώρες"
  }`;

  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  }

  return (
    <g transform={`translate(${x} 26)`}>
      <motion.g
        role="button"
        tabIndex={0}
        aria-label={`${court.name} — ${court.subtitle}. ${availabilityLabel}`}
        aria-pressed={selected}
        onClick={onSelect}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
        onFocus={() => onHover(true)}
        onBlur={() => onHover(false)}
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.99 }}
        className="cursor-pointer outline-none"
      >
        <title>{`${court.name}: ${availabilityLabel}`}</title>
        {selected ? (
          <rect
            x="-7"
            y="-7"
            width="264"
            height="294"
            rx="13"
            className="fill-none stroke-padel-yellow"
            strokeWidth="5"
          />
        ) : null}
        <rect width="250" height="280" rx="7" className="fill-charcoal stroke-charcoal" strokeWidth="3" />
        <rect x="10" y="10" width="230" height="260" rx="2" className="fill-court" />
        <rect
          x="21"
          y="21"
          width="208"
          height="238"
          className="fill-none stroke-card"
          strokeWidth="2.5"
        />
        <path d="M12 140H238" className="stroke-card" strokeWidth="3" />
        <path d="M12 136H238M12 144H238" className="stroke-charcoal/35" strokeWidth="1" />
        <path d="M21 79H229M21 201H229M125 79V201" className="stroke-card" strokeWidth="2" />
        <path d="M6 20V260M244 20V260" className="stroke-card/35" strokeWidth="1" strokeDasharray="5 5" />
        <text x="125" y="48" textAnchor="middle" className="fill-card font-display text-[13px] font-bold tracking-wide">
          ΓΗΠΕΔΟ {number}
        </text>
        <text x="125" y="65" textAnchor="middle" className="fill-card/75 font-sans text-[10px] font-medium tracking-widest">
          {court.subtitle.toUpperCase()}
        </text>
        {selected ? (
          <g transform="translate(222 -8)">
            <circle r="16" className="fill-padel-yellow shadow-selected" />
            <path d="M-6 0L-2 4L7 -5" className="fill-none stroke-padel-yellow-foreground" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : null}
      </motion.g>
      <text x="125" y="306" textAnchor="middle" className="fill-charcoal font-display text-[13px] font-bold">
        {court.name} — {court.subtitle}
      </text>
    </g>
  );
}

export function CourtMap({
  courtFilter,
  selection,
  dateKey,
  duration,
  bookings,
  onCourtChange,
}: CourtMapProps) {
  const [hoveredCourt, setHoveredCourt] = useState<CourtId | null>(null);
  const selectedCourt = courtFilter === "all" ? selection?.courtId : courtFilter;
  const hovered = COURTS.find((court) => court.id === hoveredCourt);
  const hoveredCount = hovered
    ? getCourtAvailabilityCount(hovered.id, dateKey, duration, bookings)
    : 0;

  return (
    <section className="card-surface overflow-hidden" aria-labelledby="court-selection-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft font-display text-xs font-bold text-primary">
            1
          </span>
          <h2 id="court-selection-title" className="font-display text-base font-bold tracking-tight text-brand-navy">
            Επίλεξε Γήπεδο
          </h2>
        </div>
        <Button
          variant={courtFilter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => onCourtChange("all")}
          aria-pressed={courtFilter === "all"}
        >
          {courtFilter === "all" ? <Check className="size-3.5" /> : null}
          Όλα τα Γήπεδα
        </Button>
      </div>

      <div className="relative p-3 sm:p-5">
        <AnimatePresence>
          {hovered ? (
            <motion.div
              initial={{ opacity: 0, y: 5, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.97 }}
              className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full bg-charcoal px-3 py-1.5 text-xs font-semibold text-card shadow-panel"
            >
              {hovered.name}: {hoveredCount} {hoveredCount === 1 ? "διαθέσιμη ώρα" : "διαθέσιμες ώρες"}
            </motion.div>
          ) : null}
        </AnimatePresence>

        <svg
          viewBox="0 0 720 340"
          className="h-auto w-full"
          role="img"
          aria-label="Κάτοψη των δύο γηπέδων Padel XP και της γραμματείας"
        >
          <rect x="4" y="4" width="712" height="332" rx="24" className="fill-turf stroke-turf-border/45" strokeWidth="2" />
          <path d="M18 30V18H30M690 18H702V30M18 310V322H30M690 322H702V310" className="fill-none stroke-turf-border" strokeWidth="3" strokeLinecap="round" />
          {COURTS.map((court, index) => (
            <CourtDiagram
              key={court.id}
              court={court}
              x={index === 0 ? 28 : 310}
              selected={selectedCourt === court.id}
              availabilityCount={getCourtAvailabilityCount(court.id, dateKey, duration, bookings)}
              onSelect={() => onCourtChange(court.id)}
              onHover={(isHovered) => setHoveredCourt(isHovered ? court.id : null)}
            />
          ))}
          <g aria-hidden="true">
            <rect x="606" y="104" width="82" height="132" rx="9" className="fill-card stroke-turf-border" strokeWidth="2" />
            <rect x="624" y="157" width="45" height="79" rx="4" className="fill-secondary stroke-charcoal/50" />
            <circle cx="659" cy="197" r="2.5" className="fill-charcoal" />
            <path d="M616 137H678M616 146H678" className="stroke-border" strokeWidth="2" />
            <text x="647" y="91" textAnchor="middle" className="fill-charcoal font-sans text-[11px] font-semibold">
              Γραμματεία
            </text>
          </g>
        </svg>
        <p className="mt-1 text-center text-xs text-muted-foreground">
          Πάτησε σε ένα γήπεδο για να δεις μόνο τις δικές του διαθέσιμες ώρες.
        </p>
      </div>
    </section>
  );
}
