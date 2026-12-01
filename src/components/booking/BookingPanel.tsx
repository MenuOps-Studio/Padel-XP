import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  Clock3,
  Download,
  MapPin,
  RotateCcw,
  Trophy,
} from "lucide-react";

import { CheckoutForm } from "@/components/booking/CheckoutForm";
import { Button } from "@/components/ui/button";
import { COURTS, VENUE } from "@/data/clubConfig";
import {
  downloadCalendarFile,
  formatLongDate,
  formatTimeRange,
  type Booking,
  type ConfirmedBooking,
  type SlotSelection,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

interface BookingPanelProps {
  selection: SlotSelection | null;
  confirmed: ConfirmedBooking | null;
  bookings: readonly Booking[];
  onConfirm: (booking: ConfirmedBooking) => void;
  onChangeSelection: () => void;
  onNewBooking: () => void;
  embedded?: boolean;
}

function SelectionSummary({ selection, onChange }: { selection: SlotSelection; onChange: () => void }) {
  const court = COURTS.find((item) => item.id === selection.courtId);

  return (
    <div className="mb-5 rounded-xl border border-primary/15 bg-primary-soft p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-sm font-bold text-brand-navy">
            {court?.name} — {court?.subtitle}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{formatLongDate(selection.dateKey)}</p>
        </div>
        <Button type="button" variant="link" size="sm" onClick={onChange} className="text-xs">
          Αλλαγή
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-primary/10 pt-3 text-xs font-medium text-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock3 className="size-3.5 text-primary" />
          {formatTimeRange(selection.startTime, selection.duration)}
        </span>
        <span>{selection.duration} λεπτά</span>
      </div>
    </div>
  );
}

function BookingPass({ booking, onNewBooking }: { booking: ConfirmedBooking; onNewBooking: () => void }) {
  const court = COURTS.find((item) => item.id === booking.courtId);

  return (
    <motion.div
      key="confirmed"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className={cn("p-5 sm:p-6")}
    >
      <div className="text-center">
        <motion.div
          initial={{ scale: 0, rotate: -18 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
          className="relative mx-auto flex size-16 items-center justify-center rounded-full bg-success-soft text-success"
        >
          <span className="absolute inset-0 rounded-full border-4 border-padel-yellow/60" />
          <Check className="size-8" strokeWidth={3} />
        </motion.div>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-success">Επιβεβαιώθηκε</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-brand-navy">
          Τα λέμε στο γήπεδο!
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Κωδικός κράτησης <strong className="font-display text-foreground">#{booking.code}</strong>
        </p>
      </div>

      <div className="relative mt-6 overflow-hidden rounded-2xl border border-border bg-background">
        <div className="h-1.5 bg-padel-yellow" />
        <div className="space-y-4 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Trophy className="size-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold">Padel XP</p>
              <p className="text-xs text-muted-foreground">Ψηφιακή Κάρτα Κράτησης</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-y border-dashed border-border py-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Γήπεδο</p>
              <p className="mt-1 text-sm font-bold">{court?.name}</p>
              <p className="text-xs text-muted-foreground">{court?.subtitle}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Σύνολο</p>
              <p className="mt-1 font-display text-xl font-extrabold text-brand-navy">{booking.total}€</p>
              <p className="text-xs text-muted-foreground">Πληρωμή στον χώρο</p>
            </div>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex gap-2.5">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{formatLongDate(booking.dateKey)}</span>
            </div>
            <div className="flex gap-2.5">
              <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{formatTimeRange(booking.startTime, booking.duration)} · {booking.duration} λεπτά</span>
            </div>
            <div className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{VENUE.address}</span>
            </div>
          </div>
          <div className="border-t border-border pt-3 text-xs">
            <p className="font-semibold">{booking.customer.fullName}</p>
            <p className="mt-0.5 text-muted-foreground">{booking.customer.phone} · {booking.customer.email}</p>
          </div>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        className="mt-5 w-full"
        onClick={() => downloadCalendarFile(booking, court?.name ?? "Γήπεδο")}
      >
        <Download className="size-4" />
        Προσθήκη στο Ημερολόγιο (.ics)
      </Button>
      <Button type="button" variant="secondary" className="mt-2 w-full" onClick={onNewBooking}>
        <RotateCcw className="size-4" />
        Νέα Κράτηση
      </Button>
    </motion.div>
  );
}

export function BookingPanel({
  selection,
  confirmed,
  bookings,
  onConfirm,
  onChangeSelection,
  onNewBooking,
  embedded = false,
}: BookingPanelProps) {
  return (
    <div
      className={cn(
        "overflow-hidden",
        !embedded && "card-surface shadow-panel",
        embedded && "bg-background",
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        {confirmed ? (
          <BookingPass key="pass" booking={confirmed} onNewBooking={onNewBooking} />
        ) : selection ? (
          <motion.div
            key={`${selection.courtId}-${selection.dateKey}-${selection.startTime}-${selection.duration}`}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="p-4 sm:p-5"
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft font-display text-xs font-bold text-primary">
                3
              </span>
              <h2 className="font-display text-base font-bold tracking-tight text-brand-navy">
                Στοιχεία &amp; Επιβεβαίωση
              </h2>
            </div>
            <SelectionSummary selection={selection} onChange={onChangeSelection} />
            <CheckoutForm
              key={`${selection.courtId}-${selection.dateKey}-${selection.startTime}-${selection.duration}`}
              selection={selection}
              bookings={bookings}
              onConfirm={onConfirm}
            />
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex min-h-[25rem] flex-col items-center justify-center px-8 py-12 text-center"
          >
            <div className="relative flex size-20 items-center justify-center rounded-full bg-primary-soft">
              <span className="absolute -right-1 top-1 size-4 rounded-full border-4 border-card bg-padel-yellow" />
              <CalendarDays className="size-8 text-primary" strokeWidth={1.6} />
            </div>
            <h2 className="mt-5 font-display text-lg font-bold tracking-tight text-brand-navy">
              Η κράτησή σου ξεκινά εδώ
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Επίλεξε ένα γήπεδο και μια διαθέσιμη ώρα από αριστερά για να ολοκληρώσεις την κράτησή σου.
            </p>
            <div className="mt-5 flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success" />
              Επιβεβαίωση σε λιγότερο από 30″
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
