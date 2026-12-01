import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { useState } from "react";

import { BookingPanel } from "@/components/booking/BookingPanel";
import { Button } from "@/components/ui/button";
import { COURTS } from "@/data/clubConfig";
import {
  formatTimeRange,
  getSlotPrice,
  type Booking,
  type ConfirmedBooking,
  type SlotSelection,
} from "@/lib/booking";

interface MobileCheckoutProps {
  selection: SlotSelection | null;
  confirmed: ConfirmedBooking | null;
  bookings: readonly Booking[];
  onConfirm: (booking: ConfirmedBooking) => void;
  onChangeSelection: () => void;
  onNewBooking: () => void;
}

export function MobileCheckout({
  selection,
  confirmed,
  bookings,
  onConfirm,
  onChangeSelection,
  onNewBooking,
}: MobileCheckoutProps) {
  const [open, setOpen] = useState(false);
  const court = COURTS.find((item) => item.id === selection?.courtId);

  function changeSelection() {
    setOpen(false);
    onChangeSelection();
  }

  function newBooking() {
    setOpen(false);
    onNewBooking();
  }

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {selection && !confirmed && !open ? (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-border bg-card p-3 shadow-float"
          >
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-muted-foreground">
                  {court?.name} · {formatTimeRange(selection.startTime, selection.duration)}
                </p>
                <p className="mt-0.5 font-display text-xl font-extrabold text-brand-navy">
                  {getSlotPrice(selection.startTime, selection.duration)}€
                </p>
              </div>
              <Button type="button" onClick={() => setOpen(true)}>
                Συνέχεια
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <AnimatePresence>
          {open && (selection || confirmed) ? (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild forceMount>
                <motion.div
                  className="fixed inset-0 z-[60] bg-charcoal/45 backdrop-blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
              </Dialog.Overlay>
              <Dialog.Content asChild forceMount>
                <motion.div
                  className="fixed inset-x-0 bottom-0 z-[61] max-h-[92dvh] overflow-y-auto rounded-t-3xl border-t border-border bg-background shadow-float"
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 360, damping: 36 }}
                >
                  <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md">
                    <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-border" />
                    <Dialog.Title className="pt-1 font-display text-sm font-bold text-brand-navy">
                      {confirmed ? "Η κράτησή σου" : "Ολοκλήρωση κράτησης"}
                    </Dialog.Title>
                    <Dialog.Description className="sr-only">
                      Συμπλήρωσε τα στοιχεία σου ή δες την επιβεβαίωση της κράτησης.
                    </Dialog.Description>
                    <Dialog.Close asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Κλείσιμο κράτησης" className="mt-1">
                        <X className="size-4" />
                      </Button>
                    </Dialog.Close>
                  </div>
                  <BookingPanel
                    embedded
                    selection={selection}
                    confirmed={confirmed}
                    bookings={bookings}
                    onConfirm={onConfirm}
                    onChangeSelection={changeSelection}
                    onNewBooking={newBooking}
                  />
                </motion.div>
              </Dialog.Content>
            </Dialog.Portal>
          ) : null}
        </AnimatePresence>
      </Dialog.Root>
    </div>
  );
}
