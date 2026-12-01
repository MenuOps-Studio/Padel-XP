import { ArrowLeft, Info } from "lucide-react";
import { useState } from "react";

import { InfoDialog } from "@/components/booking/InfoDialog";
import { PadelLogo } from "@/components/booking/PadelLogo";
import { Button } from "@/components/ui/button";

export function BookingHeader() {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 h-16 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <PadelLogo />
            <div className="hidden h-7 w-px bg-border sm:block" />
            <span className="hidden items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary sm:inline-flex">
              <span className="size-1.5 rounded-full bg-success" />
              Online Κρατήσεις
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setInfoOpen(true)}
              aria-label="Τιμές και πληροφορίες"
            >
              <Info className="size-4" />
              <span className="hidden md:inline">Τιμές &amp; Πληροφορίες</span>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a
                href="https://padelxp.gr"
                target="_blank"
                rel="noreferrer"
                aria-label="Επιστροφή στο padelxp.gr"
              >
                <ArrowLeft className="size-4" />
                <span className="text-xs sm:text-sm">padelxp.gr</span>
              </a>
            </Button>
          </div>
        </div>
      </header>
      <InfoDialog open={infoOpen} onOpenChange={setInfoOpen} />
    </>
  );
}
