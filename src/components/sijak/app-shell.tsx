"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Bus,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  ClipboardPlus,
  FileSpreadsheet,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Settings,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BERANDA_BY_ROLE,
  NAV_ITEMS,
  type NavIconKey,
} from "@/lib/beranda-data";
import {
  IS_DEMO_MODE,
  ROLE_LABELS,
  canAccessRoute,
  clearSession,
  getSession,
  loginDemoRole,
} from "@/lib/session";
import {
  getDepartures,
  getViolations,
  subscribeSijakStore,
} from "@/lib/sijak-store";
import { useIsClient } from "@/lib/use-is-client";
import type {
  AppRoute,
  KeberangkatanRecord,
  PelanggaranRecord,
  SijakRole,
  SijakSession,
  SijakUser,
} from "@/types/sijak";

const EMPTY_DEPARTURES: KeberangkatanRecord[] = [];
const EMPTY_VIOLATIONS: PelanggaranRecord[] = [];
const getServerDepartures = () => EMPTY_DEPARTURES;
const getServerViolations = () => EMPTY_VIOLATIONS;

const PortalUserContext = createContext<SijakUser | null>(null);

export function usePortalUser(): SijakUser | null {
  return useContext(PortalUserContext);
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  "/beranda": "Beranda",
  "/lapangan/input": "Catat Keberangkatan",
  "/data-harian": "Data Harian",
  "/pemeriksaan": "Pemeriksaan Staf",
  "/pemantauan": "Pemantauan",
  "/pelanggaran": "Pelanggaran",
  "/laporan": "Laporan UPTAJ",
  "/admin": "Kelola Admin",
};

const ROLE_OPTIONS: DropdownOption<SijakRole>[] = (
  Object.keys(ROLE_LABELS) as SijakRole[]
).map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

function resolveRoute(pathname: string): AppRoute {
  if (pathname in ROUTE_TITLES) {
    return pathname as AppRoute;
  }
  return "/beranda";
}

function NavIcon({
  iconKey,
  className,
}: {
  iconKey: NavIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case "beranda":
      return <LayoutDashboard className={className} />;
    case "input":
      return <ClipboardPlus className={className} />;
    case "data-harian":
      return <ClipboardList className={className} />;
    case "pemeriksaan":
      return <ClipboardCheck className={className} />;
    case "pemantauan":
      return <BarChart3 className={className} />;
    case "pelanggaran":
      return <AlertTriangle className={className} />;
    case "laporan":
      return <FileSpreadsheet className={className} />;
    case "admin":
      return <Settings className={className} />;
  }
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isClient = useIsClient();
  const [sessionOverride, setSessionOverride] = useState<SijakSession | null>(
    null
  );
  const [collapsed, setCollapsed] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const prefetchedRef = useRef<Set<string>>(new Set());

  const session = sessionOverride ?? (isClient ? getSession() : null);
  const user = session?.user ?? null;
  const currentRoute = resolveRoute(pathname);
  const title = ROUTE_TITLES[currentRoute];

  const departures = useSyncExternalStore(
    subscribeSijakStore,
    getDepartures,
    getServerDepartures
  );
  const violations = useSyncExternalStore(
    subscribeSijakStore,
    getViolations,
    getServerViolations
  );

  const liveBadgeCounts = useMemo<Partial<Record<AppRoute, number>>>(() => {
    if (!user) return {};
    const cekUlangCount = departures.filter(
      (d) => d.status === "Cek Ulang"
    ).length;
    const danruPendingCount = departures.filter(
      (d) => d.status === "Dicatat"
    ).length;
    const pemeriksaanCount = departures.filter(
      (d) => d.status === "Siap Diperiksa" || d.status === "Dicatat"
    ).length;
    const sanksiAktifCount = violations.filter(
      (v) => v.statusSanksi === "Sanksi Aktif"
    ).length;

    return {
      "/data-harian":
        user.role === "danru"
          ? cekUlangCount + danruPendingCount
          : cekUlangCount,
      "/pemeriksaan": pemeriksaanCount,
      "/pelanggaran": sanksiAktifCount,
    };
  }, [user, departures, violations]);

  const allowedMenu = useMemo(() => {
    if (!user) return [];
    return NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  }, [user]);

  // Untuk navigasi bawah ponsel: maksimal 4 menu utama + 1 tombol Lainnya bila lebih dari 4 item
  const bottomTabs = useMemo(() => {
    if (allowedMenu.length <= 4) return allowedMenu;
    return allowedMenu.slice(0, 4);
  }, [allowedMenu]);

  const overflowMenu = useMemo(() => {
    if (allowedMenu.length <= 4) return [];
    return allowedMenu.slice(4);
  }, [allowedMenu]);

  const isOverflowRouteActive = useMemo(
    () => overflowMenu.some((item) => item.href === currentRoute),
    [overflowMenu, currentRoute]
  );

  const hasOverflowBadge = useMemo(
    () => overflowMenu.some((item) => (liveBadgeCounts[item.href] ?? 0) > 0),
    [overflowMenu, liveBadgeCounts]
  );

  const prefetchRoute = useCallback(
    (href: string) => {
      if (prefetchedRef.current.has(href)) return;
      prefetchedRef.current.add(href);
      router.prefetch(href);
    },
    [router]
  );

  useEffect(() => {
    if (isClient && !session) {
      router.replace("/login?status=sesi-habis");
    }
  }, [isClient, session, router]);

  // Hangatkan rute saudara saat browser senggang agar pindah halaman instan
  useEffect(() => {
    if (!isClient || allowedMenu.length === 0) return;

    const pending = allowedMenu
      .map((item) => item.href)
      .filter((href) => href !== pathname && !prefetchedRef.current.has(href));

    if (pending.length === 0) return;

    let cancelled = false;
    const timers: number[] = [];

    const startWarmup = () => {
      pending.forEach((href, index) => {
        const id = window.setTimeout(() => {
          if (!cancelled) {
            prefetchRoute(href);
          }
        }, index * 120);
        timers.push(id);
      });
    };

    const idleId =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(startWarmup, { timeout: 1000 })
        : window.setTimeout(startWarmup, 200);

    return () => {
      cancelled = true;
      if (typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      } else {
        window.clearTimeout(idleId);
      }
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isClient, allowedMenu, pathname, prefetchRoute]);

  useEffect(() => {
    if (!showNotif) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setShowNotif(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setShowNotif(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showNotif]);

  useEffect(() => {
    if (!showMobileMenu) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setShowMobileMenu(false);
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [showMobileMenu]);

  function handleLogout() {
    setShowMobileMenu(false);
    clearSession();
    router.replace("/login?status=keluar");
  }

  function handleSwitchRole(nextRole: SijakRole) {
    const remember = session?.rememberMe ?? true;
    const res = loginDemoRole(nextRole, remember);
    if (res.ok && res.session) {
      setSessionOverride(res.session);
      setShowNotif(false);
      if (!canAccessRoute(nextRole, currentRoute)) {
        router.push("/beranda");
      }
    }
  }

  if (!isClient || !user) {
    return (
      <PortalUserContext.Provider value={null}>
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
          <div className="sj-fade flex flex-col items-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-xl bg-umb-navy text-white shadow-xs">
              <Bus className="size-5" />
            </div>
            <p className="text-sm text-muted-foreground">Membuka SIJAK...</p>
          </div>
          {/* Tetap merender children pada SSR agar Next.js Instant Navigation
              memvalidasi setiap segmen rute tanpa menjatuhkan segmen. */}
          <div hidden aria-hidden="true">
            {children}
          </div>
        </div>
      </PortalUserContext.Provider>
    );
  }

  const isAuthorized = canAccessRoute(user.role, currentRoute);
  const reminders = BERANDA_BY_ROLE[user.role].reminders;
  const warningCount = reminders.filter((r) => r.severity === "warning").length;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={`hidden md:flex md:shrink-0 md:p-3 ${
          collapsed ? "md:w-[80px]" : "md:w-[248px]"
        } transition-[width] duration-200 ease-out motion-reduce:transition-none`}
      >
        <div className="sticky top-3 flex h-[calc(100vh-1.5rem)] w-full flex-col justify-between rounded-2xl border border-line bg-surface p-3 shadow-2xs">
          <div>
            <div
              className={`flex items-center border-b border-line pb-3 ${
                collapsed ? "justify-center" : "justify-between px-1.5"
              }`}
            >
              <Link
                href="/beranda"
                prefetch={true}
                onMouseEnter={() => prefetchRoute("/beranda")}
                className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-umb-navy text-white shadow-xs transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                  <Bus className="size-4" />
                </div>
                {!collapsed && (
                  <div className="leading-tight">
                    <span className="block text-sm font-extrabold tracking-tight text-foreground">
                      SIJAK
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      Pulogadung
                    </span>
                  </div>
                )}
              </Link>

              {!collapsed && (
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  aria-label="Ciutkan sidebar"
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronLeft className="size-4" />
                </button>
              )}
            </div>

            {collapsed && (
              <div className="mt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setCollapsed(false)}
                  aria-label="Lebarkan sidebar"
                  className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}

            <nav aria-label="Menu utama" className="mt-4 space-y-1">
              {allowedMenu.map((item) => {
                const isActive = currentRoute === item.href;
                const badgeCount = liveBadgeCounts[item.href] ?? 0;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onMouseEnter={() => prefetchRoute(item.href)}
                    onFocus={() => prefetchRoute(item.href)}
                    title={collapsed ? item.label : undefined}
                    className={`group relative flex min-h-11 items-center rounded-xl px-3 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      collapsed ? "justify-center px-0" : "justify-between"
                    } ${
                      isActive
                        ? "bg-accent font-semibold text-umb-navy"
                        : "font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                    }`}
                  >
                    <span
                      className={`flex items-center ${
                        collapsed ? "justify-center" : "gap-3"
                      }`}
                    >
                      <NavIcon
                        iconKey={item.icon}
                        className={`size-4 shrink-0 transition-colors duration-150 ${
                          isActive
                            ? "text-umb-navy"
                            : "text-muted-foreground group-hover:text-foreground"
                        }`}
                      />
                      {!collapsed && <span>{item.label}</span>}
                    </span>

                    {!collapsed && badgeCount > 0 && (
                      <span
                        className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold transition-colors duration-150 ${
                          isActive
                            ? "bg-umb-navy text-white"
                            : "bg-accent text-umb-navy"
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}

                    {collapsed && badgeCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 right-2.5 size-2 rounded-full bg-umb-cyan"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-line pt-3">
            <button
              type="button"
              onClick={handleLogout}
              title={collapsed ? "Keluar" : undefined}
              className={`flex min-h-11 w-full items-center rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                collapsed ? "justify-center px-0" : "gap-3"
              }`}
            >
              <LogOut className="size-4 shrink-0" />
              {!collapsed && <span>Keluar</span>}
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-8">
        <header className="sticky top-0 z-20 border-b border-line/80 bg-surface/95 backdrop-blur-sm">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-15 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <Link
                href="/beranda"
                prefetch={true}
                onMouseEnter={() => prefetchRoute("/beranda")}
                aria-label="Ke Beranda SIJAK"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-umb-navy text-white shadow-xs md:hidden"
              >
                <Bus className="size-4" />
              </Link>
              <div className="flex min-w-0 items-center gap-2.5">
                <h1 className="truncate text-base font-bold tracking-tight text-foreground sm:text-lg">
                  {title}
                </h1>
                {user.shift && (
                  <span className="hidden rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
                    {user.shift}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {IS_DEMO_MODE && (
                <div className="hidden md:block">
                  <SijakDropdown<SijakRole>
                    size="sm"
                    align="right"
                    ariaLabel="Ganti peran pratinjau"
                    value={user.role}
                    onChange={handleSwitchRole}
                    className="w-44"
                    options={ROLE_OPTIONS}
                  />
                </div>
              )}

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setShowNotif((prev) => !prev)}
                  aria-label="Buka notifikasi pengingat"
                  aria-expanded={showNotif}
                  className="relative flex size-11 items-center justify-center rounded-full border border-line bg-surface text-foreground transition-[background-color,transform] duration-150 hover:bg-surface-muted active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:rounded-xl"
                >
                  <Bell className="size-4" />
                  {warningCount > 0 && (
                    <span className="absolute top-2.5 right-2.5 flex size-2 rounded-full bg-umb-cyan ring-2 ring-surface" />
                  )}
                </button>

                {showNotif && (
                  <div className="animate-in fade-in zoom-in-95 slide-in-from-top-2 fixed inset-x-3 top-17 z-50 rounded-2xl border border-line bg-surface p-3 shadow-xl duration-150 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80 sm:origin-top-right">
                    <div className="flex items-center justify-between border-b border-line pb-2">
                      <span className="text-xs font-bold text-foreground">
                        Pengingat Hari Ini
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {reminders.length} item
                      </Badge>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {reminders.map((rem) => (
                        <Link
                          key={rem.id}
                          href={rem.href}
                          prefetch={true}
                          onMouseEnter={() => prefetchRoute(rem.href)}
                          onClick={() => setShowNotif(false)}
                          className="block rounded-xl p-2 transition-colors hover:bg-surface-muted"
                        >
                          <p className="text-xs font-semibold text-foreground">
                            {rem.title}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                            {rem.detail}
                          </p>
                          <p className="mt-1 text-[10px] font-medium text-umb-navy">
                            {rem.time}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div
                title={`${user.nama} · ${ROLE_LABELS[user.role]}`}
                className="hidden items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 md:flex"
              >
                <div className="flex size-7 items-center justify-center rounded-full bg-umb-navy text-xs font-bold text-white">
                  {user.nama.charAt(0).toUpperCase()}
                </div>
                <span className="max-w-32 truncate text-xs font-semibold text-foreground">
                  {user.nama}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowMobileMenu(true)}
                aria-label="Buka profil dan semua menu"
                className="flex size-11 items-center justify-center rounded-full border border-umb-navy/20 bg-umb-navy text-xs font-bold text-white shadow-xs transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
              >
                {user.nama.charAt(0).toUpperCase()}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-3.5 sm:px-6 sm:py-5 md:py-6">
          {isAuthorized ? (
            <PortalUserContext.Provider value={user}>
              <div key={user.role}>{children}</div>
            </PortalUserContext.Provider>
          ) : (
            <div className="sj-pop mx-auto max-w-md rounded-2xl border border-line bg-surface p-6 text-center shadow-xs">
              <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <ShieldAlert className="size-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-foreground">
                Halaman tidak tersedia
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Akun {ROLE_LABELS[user.role]} tidak membuka menu ini. Kembali ke
                Beranda untuk melanjutkan.
              </p>
              <Button
                type="button"
                onClick={() => router.push("/beranda")}
                className="mt-5 h-11 rounded-full bg-umb-navy px-6 text-white hover:bg-umb-navy-hover"
              >
                Kembali ke Beranda
              </Button>
            </div>
          )}
        </main>
      </div>

      <nav
        aria-label="Navigasi bawah ponsel"
        className="fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t border-line bg-surface/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(2,44,104,0.06)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {bottomTabs.map((item) => {
            const isActive = currentRoute === item.href;
            const badgeCount = liveBadgeCounts[item.href] ?? 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onMouseEnter={() => prefetchRoute(item.href)}
                onFocus={() => prefetchRoute(item.href)}
                className={`relative flex min-h-12 min-w-[54px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1 text-[11px] transition-colors duration-150 active:scale-95 ${
                  isActive
                    ? "bg-accent font-bold text-umb-navy"
                    : "font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                <NavIcon iconKey={item.icon} className="size-4" />
                <span className="truncate">{item.shortLabel}</span>
                {badgeCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-3 size-2 rounded-full bg-umb-cyan"
                  />
                )}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setShowMobileMenu(true)}
            aria-label="Buka semua menu dan ganti peran"
            className={`relative flex min-h-12 min-w-[54px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1 text-[11px] transition-colors duration-150 active:scale-95 ${
              showMobileMenu || isOverflowRouteActive
                ? "bg-accent font-bold text-umb-navy"
                : "font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            <LayoutGrid className="size-4" />
            <span>Lainnya</span>
            {hasOverflowBadge && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-3 size-2 rounded-full bg-umb-cyan"
              />
            )}
          </button>
        </div>
      </nav>

      {showMobileMenu && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu dan akun SIJAK"
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/45 backdrop-blur-[1px] md:hidden"
          onClick={() => setShowMobileMenu(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-in slide-in-from-bottom-4 fade-in max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl duration-200"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />

            <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-umb-navy text-sm font-bold text-white">
                  {user.nama.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {user.nama}
                  </p>
                  <p className="truncate text-xs text-umb-navy">
                    {ROLE_LABELS[user.role]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileMenu(false)}
                aria-label="Tutup menu"
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            {IS_DEMO_MODE && (
              <div className="mt-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <UserCheck className="size-3.5 text-umb-navy" />
                  Ganti Peran
                </p>
                <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
                  {(Object.keys(ROLE_LABELS) as SijakRole[]).map((role) => {
                    const active = user.role === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleSwitchRole(role)}
                        className={`min-h-9 shrink-0 rounded-full px-3 text-[11px] font-semibold transition-colors ${
                          active
                            ? "bg-umb-navy text-white"
                            : "border border-line bg-background text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {ROLE_LABELS[role]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(overflowMenu.length > 0
              ? [
                  {
                    title: `Fitur Lainnya (${overflowMenu.length})`,
                    items: overflowMenu,
                    featured: true,
                  },
                  {
                    title: `Menu Utama (${bottomTabs.length})`,
                    items: bottomTabs,
                    featured: false,
                  },
                ]
              : [
                  {
                    title: `Semua Menu (${allowedMenu.length})`,
                    items: allowedMenu,
                    featured: false,
                  },
                ]
            ).map((section) => (
              <div key={section.title} className="mt-4">
                <p
                  className={`mb-1.5 text-[11px] font-semibold uppercase tracking-wide ${
                    section.featured ? "text-umb-navy" : "text-muted-foreground"
                  }`}
                >
                  {section.title}
                </p>
                <div
                  className={`divide-y divide-line rounded-2xl border ${
                    section.featured
                      ? "border-umb-navy/15 bg-accent/25"
                      : "border-line bg-background/60"
                  }`}
                >
                  {section.items.map((item) => {
                    const isActive = currentRoute === item.href;
                    const badgeCount = liveBadgeCounts[item.href] ?? 0;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={true}
                        onMouseEnter={() => prefetchRoute(item.href)}
                        onClick={() => setShowMobileMenu(false)}
                        className={`flex min-h-14 items-center justify-between gap-3 px-3.5 py-2.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl ${
                          isActive
                            ? "bg-accent font-semibold text-umb-navy"
                            : "text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                              isActive
                                ? "bg-umb-navy text-white"
                                : section.featured
                                  ? "border border-line bg-surface text-umb-navy"
                                  : "border border-line bg-surface text-muted-foreground"
                            }`}
                          >
                            <NavIcon iconKey={item.icon} className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {item.label}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {item.hint}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {badgeCount > 0 && (
                            <span className="rounded-full bg-umb-navy px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                              {badgeCount}
                            </span>
                          )}
                          <ArrowRight className="size-3.5 text-muted-foreground" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="mt-4 border-t border-line pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleLogout}
                className="h-11 w-full rounded-full border-destructive/30 bg-surface text-xs font-semibold text-destructive hover:bg-destructive/10"
              >
                <LogOut className="mr-1.5 size-4" />
                Keluar dari Akun
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
