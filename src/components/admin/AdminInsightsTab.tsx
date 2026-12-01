import {
  BarChart3,
  Clock3,
  Download,
  Phone,
  Search,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  fetchAdminCustomers,
  fetchAdminMonthBookings,
  type AdminBooking,
  type AdminCustomer,
} from "@/lib/adminApi";

function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatDateShort(dateKey: string): string {
  const [y, m, d] = dateKey.split("-");
  if (!y || !m || !d) return dateKey;
  return `${d}/${m}/${y}`;
}

function csvEscape(value: string | number): string {
  const str = String(value).replaceAll('"', '""');
  return `"${str}"`;
}

function downloadCustomersCsv(customers: readonly AdminCustomer[]): void {
  const headers = [
    "Ονοματεπώνυμο",
    "Κινητό",
    "Email",
    "Κρατήσεις",
    "Σύνολο (€)",
    "Τελευταία Κράτηση",
  ];

  const rows = customers.map((c) =>
    [
      csvEscape(c.name),
      csvEscape(c.phone),
      csvEscape(c.email),
      csvEscape(c.bookingsCount),
      csvEscape(c.totalSpent),
      csvEscape(formatDateShort(c.lastBookingDate)),
    ].join(","),
  );

  // \uFEFF = UTF-8 BOM ώστε το Excel να διαβάζει σωστά τα Ελληνικά
  const csvContent = `\uFEFF${headers.map(csvEscape).join(",")}\r\n${rows.join("\r\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `padel-xp-pelatologio-${getCurrentMonthKey()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function AdminInsightsTab() {
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey);
  const [monthBookings, setMonthBookings] = useState<AdminBooking[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [search, setSearch] = useState("");
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMonth = useCallback(async () => {
    try {
      setLoadingMonth(true);
      setError(null);
      const data = await fetchAdminMonthBookings(monthKey);
      setMonthBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Σφάλμα φόρτωσης μήνα.");
    } finally {
      setLoadingMonth(false);
    }
  }, [monthKey]);

  useEffect(() => {
    void loadMonth();
  }, [loadMonth]);

  useEffect(() => {
    void fetchAdminCustomers()
      .then((list) => setCustomers(list))
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Σφάλμα φόρτωσης πελατολογίου.",
        ),
      )
      .finally(() => setLoadingCustomers(false));
  }, []);

  const stats = useMemo(() => {
    const confirmed = monthBookings.filter((b) => b.status === "confirmed");
    const cancelledCount = monthBookings.length - confirmed.length;
    const revenue = confirmed.reduce((sum, b) => sum + b.totalPrice, 0);
    const onlineCount = confirmed.filter((b) => b.source === "online").length;
    const phoneCount = confirmed.length - onlineCount;
    const onlinePct =
      confirmed.length > 0
        ? Math.round((onlineCount / confirmed.length) * 100)
        : 0;

    const hourCounts = new Map<string, number>();
    for (const b of confirmed) {
      hourCounts.set(b.startTime, (hourCounts.get(b.startTime) ?? 0) + 1);
    }

    const sortedHours = Array.from(hourCounts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0]),
    );

    let peakHour: { time: string; count: number } | null = null;
    for (const [time, count] of sortedHours) {
      if (!peakHour || count > peakHour.count) {
        peakHour = { time, count };
      }
    }

    return {
      confirmedCount: confirmed.length,
      cancelledCount,
      revenue,
      onlineCount,
      phoneCount,
      onlinePct,
      sortedHours,
      peakHour,
    };
  }, [monthBookings]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q),
    );
  }, [customers, search]);

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </div>
      )}

      {/* Μηνιαία Εικόνα */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <BarChart3 className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-brand-navy">
                Μηνιαία Εικόνα
              </h2>
              <p className="text-xs text-muted-foreground">
                Κρατήσεις, έσοδα και ώρες αιχμής
              </p>
            </div>
          </div>

          <input
            type="month"
            value={monthKey}
            onChange={(e) => {
              if (e.target.value) setMonthKey(e.target.value);
            }}
            className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm font-semibold text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Ενεργές Κρατήσεις
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-brand-navy">
              {loadingMonth ? "—" : stats.confirmedCount}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {stats.cancelledCount} ακυρωμένες
            </p>
          </div>

          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Έσοδα Μήνα
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-brand-navy">
              {loadingMonth ? "—" : `${stats.revenue}€`}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Από επιβεβαιωμένες κρατήσεις
            </p>
          </div>

          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Online vs Τηλεφωνικές
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-brand-navy">
              {loadingMonth ? "—" : `${stats.onlinePct}%`}
              <span className="ml-1 text-xs font-semibold text-primary">
                Online
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {stats.onlineCount} online · {stats.phoneCount} τηλεφωνικές
            </p>
          </div>

          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Ώρα Αιχμής
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-brand-navy">
              {loadingMonth ? "—" : (stats.peakHour?.time ?? "—")}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {stats.peakHour
                ? `${stats.peakHour.count} κρατήσεις τον μήνα`
                : "Χωρίς δεδομένα"}
            </p>
          </div>
        </div>

        {/* Κατανομή Ωρών Αιχμής */}
        {!loadingMonth && stats.sortedHours.length > 0 && (
          <div className="mt-5 border-t border-border pt-4">
            <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Clock3 className="size-3.5 text-primary" />
              Κατανομή κρατήσεων ανά ώρα
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {stats.sortedHours.map(([time, count]) => {
                const max = stats.peakHour?.count ?? 1;
                const widthPct = Math.max(12, Math.round((count / max) * 100));
                return (
                  <div
                    key={time}
                    className="rounded-xl border border-border bg-background px-3 py-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-brand-navy">{time}</span>
                      <span className="font-semibold text-muted-foreground">
                        {count}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Mini Πελατολόγιο */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-padel-yellow/35 text-brand-navy">
              <Users className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-brand-navy">
                Πελατολόγιο ({customers.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Όλοι οι μοναδικοί παίκτες — έτοιμο για ενημερώσεις &amp; τουρνουά
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-60 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Αναζήτηση ονόματος ή κινητού..."
                className="w-full rounded-xl border border-border bg-background py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={filteredCustomers.length === 0}
              onClick={() => downloadCustomersCsv(filteredCustomers)}
            >
              <Download className="size-4" />
              Export CSV (Excel)
            </Button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          {loadingCustomers ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Φόρτωση πελατολογίου...
            </p>
          ) : filteredCustomers.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Δεν βρέθηκαν παίκτες.
            </p>
          ) : (
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="py-2.5 pr-4">Παίκτης</th>
                  <th className="py-2.5 pr-4">Κινητό</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4 text-center">Κρατήσεις</th>
                  <th className="py-2.5 pr-4 text-right">Σύνολο</th>
                  <th className="py-2.5 text-right">Τελ. Επίσκεψη</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCustomers.map((customer) => (
                  <tr
                    key={`${customer.phone}-${customer.name}`}
                    className="hover:bg-secondary/40"
                  >
                    <td className="py-3 pr-4 font-semibold text-foreground">
                      {customer.name}
                    </td>
                    <td className="py-3 pr-4">
                      {customer.phone !== "—" ? (
                        <a
                          href={`tel:${customer.phone}`}
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <Phone className="size-3" />
                          {customer.phone}
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted-foreground">
                      {customer.email || "—"}
                    </td>
                    <td className="py-3 pr-4 text-center">
                      <span className="inline-flex rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                        {customer.bookingsCount}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right font-display font-bold text-brand-navy">
                      {customer.totalSpent}€
                    </td>
                    <td className="py-3 text-right text-xs text-muted-foreground">
                      {formatDateShort(customer.lastBookingDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}