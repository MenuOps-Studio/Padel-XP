import type { Session } from "@supabase/supabase-js";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Ban,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Globe,
  Lock,
  LogOut,
  Phone,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminInsightsTab } from "@/components/admin/AdminInsightsTab";
import { Button } from "@/components/ui/button";
import {
  applyPricingRules,
  COURTS,
  type CourtDuration,
  type CourtFilter,
  type CourtId,
} from "@/data/clubConfig";
import {
  cancelAdminBooking,
  createBlockedSlot,
  createPhoneBooking,
  deleteBlockedSlot,
  fetchAdminDayData,
  type AdminBlockedSlot,
  type AdminBooking,
} from "@/lib/adminApi";
import {
  dateFromKey,
  formatLongDate,
  getSlotPrice,
  getStartTimes,
  toDateKey,
} from "@/lib/booking";
import { fetchCourtPricing } from "@/lib/bookingsApi";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Διαχείριση Κρατήσεων | Padel XP" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = dateFromKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return toDateKey(date);
}

function getCourtLabel(courtId: CourtId | null): string {
  if (courtId === null) return "Όλα τα Γήπεδα";
  const found = COURTS.find((c) => c.id === courtId);
  return found ? `${found.name} — ${found.subtitle}` : courtId;
}

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Φόρτωση διαχείρισης...
      </div>
    );
  }

  if (!session) {
    return <AdminLogin />;
  }

  return <AdminDashboard userEmail={session.user.email ?? ""} />;
}

function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError("Λάθος email ή κωδικός πρόσβασης.");
    }
    setSubmitting(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Lock className="size-5" />
          </div>
          <h1 className="font-display text-xl font-bold text-brand-navy">
            Padel XP Admin
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Είσοδος διαχειριστή κρατήσεων
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@padelxp.gr"
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Κωδικός
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Σύνδεση..." : "Είσοδος"}
          </Button>
        </form>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Επιστροφή στις κρατήσεις
          </Link>
        </div>
      </div>
    </div>
  );
}

function AdminDashboard({ userEmail }: { userEmail: string }) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [activeTab, setActiveTab] = useState<"daily" | "insights">("daily");
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [courtFilter, setCourtFilter] = useState<CourtFilter>("all");
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<AdminBlockedSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);

  const loadDay = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchAdminDayData(selectedDate);
      setBookings(data.bookings);
      setBlockedSlots(data.blockedSlots);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Σφάλμα φόρτωσης.");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadDay();
  }, [loadDay]);

  useEffect(() => {
    void fetchCourtPricing().then((livePricing) => {
      if (livePricing) applyPricingRules(livePricing);
    });
  }, []);

  const filteredBookings = useMemo(() => {
    if (courtFilter === "all") return bookings;
    return bookings.filter((b) => b.courtId === courtFilter);
  }, [bookings, courtFilter]);

  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === "confirmed"),
    [bookings],
  );

  const dailyRevenue = useMemo(
    () => confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0),
    [confirmedBookings],
  );

  async function handleCancel(booking: AdminBooking) {
    const ok = window.confirm(
      `Ακύρωση κράτησης #${booking.bookingCode} (${booking.customerName}, ${booking.startTime}–${booking.endTime});`,
    );
    if (!ok) return;

    try {
      setError(null);
      await cancelAdminBooking(booking.id);
      await loadDay();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Αποτυχία ακύρωσης.");
    }
  }

  async function handleDeleteBlock(block: AdminBlockedSlot) {
    try {
      setError(null);
      await deleteBlockedSlot(block.id);
      await loadDay();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Αποτυχία αφαίρεσης.");
    }
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-extrabold italic tracking-tight text-brand-navy">
              padel<span className="font-normal">xp</span>
            </span>
            <span className="rounded-full bg-padel-yellow/30 px-2.5 py-0.5 text-xs font-bold text-brand-navy">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {userEmail}
            </span>
            <Link
              to="/"
              className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
            >
              Site Κρατήσεων
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void supabase.auth.signOut()}
              title="Αποσύνδεση"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* Tabs Switcher */}
        <div className="mb-5 inline-flex rounded-xl border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => setActiveTab("daily")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
              activeTab === "daily"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <CalendarDays className="size-3.5" />
            Ημερήσιο Πρόγραμμα
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("insights")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
              activeTab === "insights"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <BarChart3 className="size-3.5" />
            Μηνιαία Εικόνα &amp; Πελατολόγιο
          </button>
        </div>

        {activeTab === "insights" ? (
          <AdminInsightsTab />
        ) : (
          <>
            {error && (
              <div className="mb-4 flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="text-xs underline"
                >
                  Κλείσιμο
                </button>
              </div>
            )}

            {/* Date Navigation & Main Actions */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
                >
                  <ChevronLeft className="size-4" />
                </Button>

                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-semibold text-foreground outline-none focus:border-primary"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
                >
                  <ChevronRight className="size-4" />
                </Button>

                {selectedDate !== todayKey && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedDate(todayKey)}
                  >
                    Σήμερα
                  </Button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void loadDay()}
                  title="Ανανέωση"
                >
                  <RefreshCw
                    className={cn("size-4", loading && "animate-spin")}
                  />
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowBlockModal(true)}
                >
                  <Ban className="size-4" />
                  Μπλοκάρισμα Ωρών
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowPhoneModal(true)}
                >
                  <Plus className="size-4" />
                  Τηλεφωνική Κράτηση
                </Button>
              </div>
            </div>

            <p className="mt-3 text-sm font-semibold text-brand-navy">
              {formatLongDate(selectedDate)}
            </p>

            {/* Summary KPIs */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Ενεργές Κρατήσεις
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-brand-navy">
                  {confirmedBookings.length}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Εκτιμώμενα Έσοδα Ημέρας
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-brand-navy">
                  {dailyRevenue}€
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Μπλοκαρισμένα Διαστήματα
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-brand-navy">
                  {blockedSlots.length}
                </p>
              </div>
            </div>

            {/* Court Filter Pills */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {(["all", "court-1", "court-2"] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setCourtFilter(filter)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    courtFilter === filter
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-foreground hover:bg-secondary",
                  )}
                >
                  {filter === "all" ? "Όλα τα Γήπεδα" : getCourtLabel(filter)}
                </button>
              ))}
            </div>

            {/* Bookings List */}
            <section className="mt-4 space-y-3">
              {loading ? (
                <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  Φόρτωση κρατήσεων...
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-8 text-center">
                  <CalendarDays className="mx-auto size-8 text-muted-foreground/50" />
                  <p className="mt-2 text-sm font-medium text-foreground">
                    Δεν υπάρχουν κρατήσεις για αυτή την ημέρα.
                  </p>
                </div>
              ) : (
                filteredBookings.map((booking) => {
                  const isCancelled = booking.status === "cancelled";
                  return (
                    <div
                      key={booking.id}
                      className={cn(
                        "flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center",
                        isCancelled && "opacity-55",
                      )}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-primary-soft px-2.5 py-1 font-display text-sm font-bold text-primary">
                            <Clock3 className="size-3.5" />
                            {booking.startTime} – {booking.endTime}
                          </span>
                          <span className="text-sm font-bold text-brand-navy">
                            {getCourtLabel(booking.courtId)}
                          </span>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            #{booking.bookingCode}
                          </span>
                          {booking.source === "phone" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-padel-yellow/35 px-2 py-0.5 text-[11px] font-semibold text-brand-navy">
                              <Phone className="size-3" />
                              Τηλεφωνική
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                              <Globe className="size-3" />
                              Online
                            </span>
                          )}
                          {isCancelled && (
                            <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-bold text-destructive">
                              Ακυρωμένη
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                          <span className="font-semibold text-foreground">
                            {booking.customerName}
                          </span>
                          <a
                            href={`tel:${booking.customerPhone}`}
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <Phone className="size-3.5" />
                            {booking.customerPhone}
                          </a>
                          {booking.customerEmail && (
                            <span className="text-xs text-muted-foreground">
                              {booking.customerEmail}
                            </span>
                          )}
                        </div>

                        {(booking.racketsCount > 0 ||
                          booking.ballsCount > 0 ||
                          booking.notes) && (
                          <div className="flex flex-wrap gap-2 pt-0.5 text-xs text-muted-foreground">
                            {booking.racketsCount > 0 && (
                              <span className="rounded bg-secondary px-2 py-0.5">
                                Ρακέτες: {booking.racketsCount}
                              </span>
                            )}
                            {booking.ballsCount > 0 && (
                              <span className="rounded bg-secondary px-2 py-0.5">
                                Μπαλάκια: {booking.ballsCount}
                              </span>
                            )}
                            {booking.notes && (
                              <span className="italic">«{booking.notes}»</span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-border pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                        <span className="font-display text-lg font-extrabold text-brand-navy">
                          {booking.totalPrice}€
                        </span>
                        {!isCancelled && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => void handleCancel(booking)}
                          >
                            Ακύρωση
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </section>

            {/* Blocked Slots Section */}
            {blockedSlots.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-3 text-sm font-bold text-brand-navy">
                  Μπλοκαρισμένες Ώρες ({blockedSlots.length})
                </h2>
                <div className="space-y-2">
                  {blockedSlots.map((block) => (
                    <div
                      key={block.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-amber-300/60 bg-amber-50/70 px-4 py-3 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Ban className="size-4 text-amber-700" />
                        <span className="font-bold text-foreground">
                          {block.startTime} – {block.endTime}
                        </span>
                        <span className="font-medium text-muted-foreground">
                          • {getCourtLabel(block.courtId)}
                        </span>
                        {block.reason && (
                          <span className="rounded bg-white/80 px-2 py-0.5 text-xs text-amber-900">
                            {block.reason}
                          </span>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleDeleteBlock(block)}
                        title="Αφαίρεση μπλοκαρίσματος"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {showPhoneModal && (
        <PhoneBookingModal
          dateKey={selectedDate}
          onClose={() => setShowPhoneModal(false)}
          onSaved={() => {
            setShowPhoneModal(false);
            void loadDay();
          }}
        />
      )}

      {showBlockModal && (
        <BlockSlotModal
          dateKey={selectedDate}
          onClose={() => setShowBlockModal(false)}
          onSaved={() => {
            setShowBlockModal(false);
            void loadDay();
          }}
        />
      )}
    </div>
  );
}

function PhoneBookingModal({
  dateKey,
  onClose,
  onSaved,
}: {
  dateKey: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [courtId, setCourtId] = useState<CourtId>("court-1");
  const [duration, setDuration] = useState<CourtDuration>(60);
  const startTimes = useMemo(() => getStartTimes(duration), [duration]);
  const [startTime, setStartTime] = useState(startTimes[0] ?? "09:00");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const price = getSlotPrice(startTime, duration);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createPhoneBooking({
        courtId,
        dateKey,
        startTime,
        duration,
        customerName,
        customerPhone,
        notes,
        totalPrice: price,
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Σφάλμα καταχώρησης.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-brand-navy">
            Νέα Τηλεφωνική Κράτηση
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-secondary"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Γήπεδο</label>
              <select
                value={courtId}
                onChange={(e) => setCourtId(e.target.value as CourtId)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              >
                {COURTS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.subtitle})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Διάρκεια
              </label>
              <select
                value={duration}
                onChange={(e) =>
                  setDuration(Number(e.target.value) as CourtDuration)
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              >
                <option value={60}>60 λεπτά</option>
                <option value={90}>90 λεπτά</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Ώρα Έναρξης ({formatLongDate(dateKey)})
            </label>
            <select
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              {startTimes.map((t) => (
                <option key={t} value={t}>
                  {t} ({getSlotPrice(t, duration)}€)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Ονοματεπώνυμο *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="π.χ. Γιώργος Παπαδόπουλος"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Κινητό Τηλέφωνο *
            </label>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="69xxxxxxxx"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Σημειώσεις (προαιρετικό)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="π.χ. Θέλει 2 ρακέτες"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">
              Σύνολο: <strong className="text-sm text-brand-navy">{price}€</strong>
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Άκυρο
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? "Αποθήκευση..." : "Καταχώρηση"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function BlockSlotModal({
  dateKey,
  onClose,
  onSaved,
}: {
  dateKey: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [courtId, setCourtId] = useState<CourtId | "all">("all");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("23:00");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (endTime <= startTime) {
      setError("Η ώρα λήξης πρέπει να είναι μετά την ώρα έναρξης.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await createBlockedSlot({
        courtId,
        dateKey,
        startTime,
        endTime,
        reason,
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Σφάλμα μπλοκαρίσματος.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-brand-navy">
            Μπλοκάρισμα Ωρών
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-secondary"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">Γήπεδο</label>
            <select
              value={courtId}
              onChange={(e) => setCourtId(e.target.value as CourtId | "all")}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="all">Όλα τα Γήπεδα</option>
              {COURTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.subtitle})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Από</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Έως</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Λόγος (προαιρετικό)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="π.χ. Βροχή, Τουρνουά, Συντήρηση"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Άκυρο
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Αποθήκευση..." : "Μπλοκάρισμα"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}