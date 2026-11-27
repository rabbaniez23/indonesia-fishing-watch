import { Suspense } from "react";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { AppShell } from "@/components/layout/AppShell";
import type { GlobalFilterData } from "@/components/filters/GlobalFilter";
import { addDays, defaultFilter, todayUtc } from "@/lib/analysis/period";
import { getCurrentUser } from "@/lib/auth/session";
import { listRegions } from "@/lib/regions";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

/** Sesi diverifikasi di server untuk setiap request; rute terlindungi tetap diverifikasi per halaman & proxy. */
async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <AppShell
      isAdmin={user?.role === "admin"}
      account={<AccountMenu user={user} />}
      filter={user ? globalFilterData() : null}
    >
      {children}
    </AppShell>
  );
}

/** Data filter global di topbar; null bila belum ada wilayah tervalidasi (halaman menjelaskan sendiri). */
function globalFilterData(): GlobalFilterData | null {
  const regions = listRegions().filter((r) => r.analyzable);
  if (regions.length === 0) return null;
  const defaults = defaultFilter(regions[0].id);
  return {
    regions: regions.map((r) => ({ id: r.id, name: r.name })),
    defaults: { regionId: defaults.regionId, from: defaults.from, to: defaults.to },
    maxDate: addDays(todayUtc(), -1),
  };
}

function ShellFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-busy="true">
      <p className="text-ink-muted">Memeriksa sesi…</p>
    </div>
  );
}
