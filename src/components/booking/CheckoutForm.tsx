import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LoaderCircle, Minus, Plus, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { RENTAL_ADDONS } from "@/data/clubConfig";
import {
  calculateTotal,
  generateBookingCode,
  getSlotPrice,
  isCourtAvailable,
  isValidGreekMobile,
  normalizeGreekMobile,
  type Booking,
  type ConfirmedBooking,
  type SlotSelection,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

const guestSchema = z.object({
  fullName: z.string().trim().min(3, "Συμπλήρωσε το ονοματεπώνυμό σου."),
  phone: z
    .string()
    .refine(isValidGreekMobile, "Δώσε 10ψήφιο ελληνικό κινητό που ξεκινά με 69."),
  email: z.string().trim().email("Συμπλήρωσε ένα έγκυρο email."),
  notes: z.string().trim().max(300, "Οι σημειώσεις μπορούν να έχουν έως 300 χαρακτήρες.").optional(),
});

type GuestFormValues = z.infer<typeof guestSchema>;

interface CheckoutFormProps {
  selection: SlotSelection;
  bookings: readonly Booking[];
  onConfirm: (booking: ConfirmedBooking) => void;
}

interface StepperProps {
  icon: ReactNode;
  label: string;
  priceLabel: string;
  value: number;
  maximum: number;
  onChange: (value: number) => void;
}

function EquipmentStepper({ icon, label, priceLabel, value, maximum, onChange }: StepperProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground">{label}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{priceLabel}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value === 0}
          aria-label={`Μείωση: ${label}`}
        >
          <Minus className="size-3.5" />
        </Button>
        <span className="w-5 text-center font-display text-sm font-bold" aria-live="polite">
          {value}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onChange(Math.min(maximum, value + 1))}
          disabled={value === maximum}
          aria-label={`Αύξηση: ${label}`}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

function RacketIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.8">
      <ellipse cx="15" cy="8" rx="5" ry="6.5" transform="rotate(35 15 8)" />
      <path d="M11.5 12.5L5 20" strokeLinecap="round" />
      <circle cx="15" cy="6" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="17" cy="9" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function BallIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.8">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M5.5 6.5C10 8 12.5 12 13 20M18.5 5.5C16 10 11 13 3.8 13.5" />
    </svg>
  );
}

export function CheckoutForm({ selection, bookings, onConfirm }: CheckoutFormProps) {
  const [racketCount, setRacketCount] = useState(0);
  const [ballCount, setBallCount] = useState(0);
  const [notesOpen, setNotesOpen] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GuestFormValues>({
    resolver: zodResolver(guestSchema),
    defaultValues: { fullName: "", phone: "", email: "", notes: "" },
  });

  const courtPrice = getSlotPrice(selection.startTime, selection.duration);
  const total = calculateTotal(selection, racketCount, ballCount);

  async function submit(values: GuestFormValues) {
    if (
      !isCourtAvailable(
        selection.courtId,
        selection.dateKey,
        selection.startTime,
        selection.duration,
        bookings,
      )
    ) {
      setError("root", {
        message: "Αυτή η ώρα μόλις κλείστηκε. Επίλεξε μια άλλη διαθέσιμη ώρα.",
      });
      return;
    }

    await new Promise((resolve) => window.setTimeout(resolve, 650));
    const notes = values.notes?.trim();

    onConfirm({
      ...selection,
      id: globalThis.crypto?.randomUUID?.() ?? `booking-${Date.now()}`,
      code: generateBookingCode(),
      customer: {
        fullName: values.fullName.trim(),
        phone: normalizeGreekMobile(values.phone),
        email: values.email.trim(),
        ...(notes ? { notes } : {}),
      },
      racketCount,
      ballCount,
      total,
    });
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Εξοπλισμός <span className="font-normal normal-case">(προαιρετικό)</span>
          </h3>
        </div>
        <div className="space-y-2">
          <EquipmentStepper
            icon={<RacketIcon />}
            label="Ενοικίαση Ρακέτας"
            priceLabel={`+${RENTAL_ADDONS.rackets.unitPrice}€ / τεμ.`}
            value={racketCount}
            maximum={RENTAL_ADDONS.rackets.maximum}
            onChange={setRacketCount}
          />
          <EquipmentStepper
            icon={<BallIcon />}
            label="Κουτί Μπαλάκια"
            priceLabel={`+${RENTAL_ADDONS.balls.unitPrice}€`}
            value={ballCount}
            maximum={RENTAL_ADDONS.balls.maximum}
            onChange={setBallCount}
          />
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Στοιχεία παίκτη
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-success">
            <ShieldCheck className="size-3" />
            Χωρίς λογαριασμό
          </span>
        </div>
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold">Ονοματεπώνυμο</span>
            <input
              {...register("fullName")}
              className="field-control"
              placeholder="π.χ. Γιώργος Παπαδόπουλος"
              autoComplete="name"
              aria-invalid={Boolean(errors.fullName)}
            />
            {errors.fullName ? <span role="alert" className="mt-1 block text-xs text-destructive">{errors.fullName.message}</span> : null}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold">Κινητό Τηλέφωνο</span>
            <input
              {...register("phone")}
              className="field-control"
              placeholder="π.χ. 6912345678"
              autoComplete="tel"
              inputMode="tel"
              aria-invalid={Boolean(errors.phone)}
            />
            {errors.phone ? <span role="alert" className="mt-1 block text-xs text-destructive">{errors.phone.message}</span> : null}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold">Email</span>
            <input
              {...register("email")}
              type="email"
              className="field-control"
              placeholder="name@example.gr"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email ? <span role="alert" className="mt-1 block text-xs text-destructive">{errors.email.message}</span> : null}
          </label>

          <div className="rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setNotesOpen((current) => !current)}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between px-3 text-xs font-semibold text-muted-foreground"
              aria-expanded={notesOpen}
            >
              Προσθήκη σημειώσεων <span className="font-normal">(προαιρετικό)</span>
              <ChevronDown className={cn("size-4 transition-transform", notesOpen && "rotate-180")} />
            </button>
            <AnimatePresence initial={false}>
              {notesOpen ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-3 pb-3">
                    <textarea
                      {...register("notes")}
                      rows={2}
                      className="field-control min-h-20 resize-none"
                      placeholder="Κάτι που πρέπει να γνωρίζει η γραμματεία;"
                      aria-invalid={Boolean(errors.notes)}
                    />
                    {errors.notes ? <span role="alert" className="mt-1 block text-xs text-destructive">{errors.notes.message}</span> : null}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <div className="space-y-2 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Κράτηση γηπέδου</span>
            <span>{courtPrice}€</span>
          </div>
          {racketCount > 0 ? (
            <div className="flex justify-between">
              <span>Ρακέτες × {racketCount}</span>
              <span>{racketCount * RENTAL_ADDONS.rackets.unitPrice}€</span>
            </div>
          ) : null}
          {ballCount > 0 ? (
            <div className="flex justify-between">
              <span>Κουτιά μπαλάκια × {ballCount}</span>
              <span>{ballCount * RENTAL_ADDONS.balls.unitPrice}€</span>
            </div>
          ) : null}
        </div>
        <div className="mt-3 flex items-end justify-between border-t border-border pt-3">
          <span className="text-sm font-semibold">Σύνολο</span>
          <span className="font-display text-2xl font-extrabold tracking-tight text-brand-navy">{total}€</span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          Πληρωμή στη γραμματεία του χώρου πριν τον αγώνα.
        </p>
        {errors.root ? (
          <p role="alert" className="mt-3 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
            {errors.root.message}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="mt-4 w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <LoaderCircle className="size-5 animate-spin" />
              Ολοκλήρωση...
            </>
          ) : (
            "Ολοκλήρωση Κράτησης"
          )}
        </Button>
      </div>
    </form>
  );
}
