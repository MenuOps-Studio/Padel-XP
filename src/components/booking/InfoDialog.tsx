import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { Clock3, ExternalLink, MapPin, Phone, X, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { OPERATING_HOURS, PRICING_RULES, VENUE } from "@/data/clubConfig";

interface InfoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InfoDialog({ open, onOpenChange }: InfoDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[70] bg-charcoal/40 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                className="fixed left-1/2 top-1/2 z-[71] max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-float sm:p-6"
                initial={{ opacity: 0, scale: 0.96, y: "-46%", x: "-50%" }}
                animate={{ opacity: 1, scale: 1, y: "-50%", x: "-50%" }}
                exit={{ opacity: 0, scale: 0.97, y: "-48%", x: "-50%" }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Dialog.Title className="font-display text-xl font-bold tracking-tight text-brand-navy">
                      Τιμές &amp; Πληροφορίες
                    </Dialog.Title>
                    <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                      Όλα όσα χρειάζεσαι πριν τον αγώνα.
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Κλείσιμο πληροφοριών">
                      <X className="size-4" />
                    </Button>
                  </Dialog.Close>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-background p-4">
                    <p className="text-xs font-semibold text-muted-foreground">60 λεπτά</p>
                    <div className="mt-3 flex items-baseline justify-between text-sm">
                      <span>Πρωί</span>
                      <strong className="font-display text-lg">{PRICING_RULES[60].daytime}€</strong>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between text-sm">
                      <span>Βράδυ</span>
                      <strong className="font-display text-lg">{PRICING_RULES[60].evening}€</strong>
                    </div>
                  </div>
                  <div className="relative overflow-hidden rounded-xl border border-padel-yellow bg-padel-yellow/15 p-4">
                    <span className="absolute right-0 top-0 rounded-bl-lg bg-padel-yellow px-2 py-1 text-[10px] font-bold text-padel-yellow-foreground">
                      Δημοφιλές
                    </span>
                    <p className="text-xs font-semibold text-muted-foreground">90 λεπτά</p>
                    <strong className="mt-3 block font-display text-3xl font-extrabold text-brand-navy">
                      {PRICING_RULES[90].daytime}€
                    </strong>
                    <p className="mt-1 text-xs text-muted-foreground">Πρωί &amp; βράδυ</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-lg bg-primary-soft px-3 py-2.5 text-xs font-medium text-primary">
                  <Zap className="size-4" />
                  Μετά τις 17:00 περιλαμβάνεται φωτισμός LED.
                </div>

                <div className="mt-6 space-y-4 border-t border-border pt-5">
                  <div className="flex gap-3">
                    <Clock3 className="mt-0.5 size-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-semibold">Ώρες λειτουργίας</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Καθημερινά, {OPERATING_HOURS.opensAt} – {OPERATING_HOURS.closesAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <MapPin className="mt-0.5 size-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-semibold">Τοποθεσία</p>
                      <a
                        href={VENUE.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        {VENUE.address}
                        <ExternalLink className="size-3.5" />
                      </a>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Phone className="mt-0.5 size-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-semibold">Τηλεφωνική κράτηση</p>
                      <a href={VENUE.phoneHref} className="mt-0.5 block text-sm text-primary hover:underline">
                        {VENUE.phoneDisplay}
                      </a>
                    </div>
                  </div>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}
