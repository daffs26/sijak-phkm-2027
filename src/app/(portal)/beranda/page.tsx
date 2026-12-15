"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Ban,
  BarChart3,
  Bus,
  ClipboardCheck,
  ClipboardList,
  ClipboardPlus,
  Clock,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import {
  BerandaBarChart,
  BerandaSegmentedGauge,
} from "@/components/sijak/beranda-charts";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import { DepartureStatusBadge } from "@/components/sijak/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  BERANDA_BY_ROLE,
  type CompactDataRow,
  type RoleBerandaContent,
  type RoleKpiCard,
} from "@/lib/beranda-data";
import { ROLE_LABELS } from "@/lib/session";
import {
  getDepartures,
  getManagedUsers,
  getMasterData,
  getShiftReplacements,
  getViolations,
  subscribeSijakStore,
} from "@/lib/sijak-store";
import type {
  KeberangkatanRecord,
  ManagedUser,
  MasterDataState,
  PelanggaranRecord,
  ShiftPenggantiRecord,
  SijakRole,
  SijakUser,
} from "@/types/sijak";

const EMPTY_DEPARTURES: KeberangkatanRecord[] = [];
const EMPTY_VIOLATIONS: PelanggaranRecord[] = [];
const EMPTY_MASTER: MasterDataState = { trayek: [], armada: [], shelter: [] };
const EMPTY_USERS: ManagedUser[] = [];
const EMPTY_REPLACEMENTS: ShiftPenggantiRecord[] = [];

const getServerDepartures = () => EMPTY_DEPARTURES;
const getServerViolations = () => EMPTY_VIOLATIONS;
const getServerMaster = () => EMPTY_MASTER;
const getServerUsers = () => EMPTY_USERS;
const getServerReplacements = () => EMPTY_REPLACEMENTS;

type QuickActionIconKey =
  | "input"
  | "data-harian"
  | "cek-ulang"
  | "siap-cek"
  | "pemeriksaan"
  | "send"
  | "return"
  | "pemantauan"
  | "pelanggaran"
  | "ban"
  | "laporan"
  | "admin";

interface MobileQuickAction {
  href: string;
  label: string;
  icon: QuickActionIconKey;
}

const MOBILE_QUICK_ACTIONS: Record<SijakRole, MobileQuickAction[]> = {
  petugas_lapangan: [
    { href: "/lapangan/input", label: "Catat", icon: "input" },
    { href: "/data-harian", label: "Data", icon: "data-harian" },
    { href: "/data-harian?filter=cek-ulang", label: "Cek Ulang", icon: "cek-ulang" },
    { href: "/data-harian?filter=siap", label: "Siap Cek", icon: "siap-cek" },
  ],
  danru: [
    { href: "/lapangan/input", label: "Catat", icon: "input" },
    { href: "/data-harian", label: "Data", icon: "data-harian" },
    { href: "/data-harian?filter=cek-ulang", label: "Cek Ulang", icon: "cek-ulang" },
    { href: "/data-harian?filter=dicatat", label: "Serah Shift", icon: "siap-cek" },
  ],
  staf_terminal: [
    { href: "/pemeriksaan", label: "Periksa", icon: "pemeriksaan" },
    { href: "/pemeriksaan?filter=diperiksa", label: "Siap Kirim", icon: "send" },
    { href: "/pemeriksaan?filter=cek-ulang", label: "Kembali", icon: "return" },
    { href: "/laporan", label: "Laporan", icon: "laporan" },
  ],
  pengawas_pimpinan: [
    { href: "/pemantauan", label: "Pantau", icon: "pemantauan" },
    { href: "/pelanggaran", label: "Pelanggaran", icon: "pelanggaran" },
    { href: "/pelanggaran?status=Sanksi%20Aktif", label: "Sanksi Aktif", icon: "ban" },
    { href: "/laporan", label: "Laporan", icon: "laporan" },
  ],
  administrator: [
    { href: "/lapangan/input", label: "Catat", icon: "input" },
    { href: "/pemeriksaan", label: "Periksa", icon: "pemeriksaan" },
    { href: "/pemantauan", label: "Pantau", icon: "pemantauan" },
    { href: "/admin", label: "Admin", icon: "admin" },
  ],
};

function QuickActionIcon({
  iconKey,
  className,
}: {
  iconKey: QuickActionIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case "input":
      return <ClipboardPlus className={className} />;
    case "data-harian":
      return <ClipboardList className={className} />;
    case "cek-ulang":
      return <AlertCircle className={className} />;
    case "siap-cek":
    case "pemeriksaan":
      return <ClipboardCheck className={className} />;
    case "send":
      return <Send className={className} />;
    case "return":
      return <RotateCcw className={className} />;
    case "pemantauan":
      return <BarChart3 className={className} />;
    case "pelanggaran":
      return <AlertTriangle className={className} />;
    case "ban":
      return <Ban className={className} />;
    case "laporan":
      return <FileSpreadsheet className={className} />;
    case "admin":
      return <Settings className={className} />;
  }
}

function KpiIcon({
  icon,
  featured,
}: {
  icon: RoleKpiCard["icon"];
  featured?: boolean;
}) {
  const iconClass = "size-4";
  const glyph =
    icon === "bus" ? (
      <Bus className={iconClass} />
    ) : icon === "users" ? (
      <Users className={iconClass} />
    ) : icon === "alert" ? (
      <AlertCircle className={iconClass} />
    ) : (
      <Clock className={iconClass} />
    );

  if (featured) {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-umb-navy shadow-xs">
        {glyph}
      </div>
    );
  }

  const circleStyle =
    icon === "users"
      ? "bg-umb-navy text-white"
      : icon === "alert"
        ? "bg-umb-cyan text-white"
        : "bg-accent text-umb-navy";

  return (
    <div
      className={`flex size-10 shrink-0 items-center justify-center rounded-full ${circleStyle}`}
    >
      {glyph}
    </div>
  );
}

function buildLiveBerandaContent(
  role: SijakRole,
  departures: KeberangkatanRecord[],
  violations: PelanggaranRecord[],
  master: MasterDataState,
  users: ManagedUser[],
  replacements: ShiftPenggantiRecord[]
): RoleBerandaContent {
  const base = BERANDA_BY_ROLE[role];
  const totalUnit = departures.length;
  const totalPax = departures.reduce((sum, d) => sum + d.jumlahPenumpang, 0);
  const cekUlangCount = departures.filter(
    (d) => d.status === "Cek Ulang"
  ).length;
  const dicatatCount = departures.filter(
    (d) => d.status === "Dicatat"
  ).length;
  const siapCount = departures.filter(
    (d) => d.status === "Siap Diperiksa"
  ).length;
  const diperiksaCount = departures.filter(
    (d) => d.status === "Diperiksa" || d.status === "Terkirim"
  ).length;
  const sanksiAktifCount = violations.filter(
    (v) => v.statusSanksi === "Sanksi Aktif"
  ).length;

  const withJeda = departures.filter((d) => d.jedaMenit !== null);
  const tepatWaktuCount = withJeda.filter(
    (d) => (d.jedaMenit ?? 99) <= 5
  ).length;
  const persenTepat =
    withJeda.length > 0
      ? Math.round((tepatWaktuCount / withJeda.length) * 100)
      : 100;
  const avgJeda =
    withJeda.length > 0
      ? (
          withJeda.reduce((s, d) => s + (d.jedaMenit ?? 5), 0) / withJeda.length
        )
          .toFixed(1)
          .replace(".", ",")
      : "5,0";

  const liveRows: CompactDataRow[] = departures.slice(0, 5).map((d) => ({
    id: d.id,
    kode: d.armadaNopol,
    trayek: d.trayekKode,
    shelter: d.shelterNama,
    jam: d.jamAktual,
    penumpang: `${d.jumlahPenumpang} org`,
    status: d.status,
  }));

  if (role === "petugas_lapangan") {
    return {
      ...base,
      summaryLine: "Ringkasan pencatatan operasional hari berjalan",
      rows: liveRows,
      gauge: {
        ...base.gauge,
        percent: persenTepat,
        leftMetricValue: String(tepatWaktuCount),
        leftMetricBadge: `${persenTepat}%`,
        rightMetricValue: String(cekUlangCount),
        rightMetricBadge: cekUlangCount > 0 ? "Selisih" : "Bersih",
      },
      kpis: [
        {
          ...base.kpis[0],
          value: String(totalUnit),
          delta: `${siapCount + diperiksaCount} Lanjut`,
          compareLabel: "Unit hari ini",
        },
        {
          ...base.kpis[1],
          value: totalPax.toLocaleString("id-ID"),
          delta: `${totalUnit > 0 ? (totalPax / totalUnit).toFixed(1).replace(".", ",") : "0"} / unit`,
          compareLabel: "Total penumpang",
        },
        {
          ...base.kpis[2],
          value: String(cekUlangCount),
          delta: cekUlangCount > 0 ? "Selisih" : "Bersih",
          deltaDirection: cekUlangCount > 0 ? "down" : "flat",
          compareLabel: cekUlangCount > 0 ? "Perlu dicek ulang" : "Tanpa selisih",
        },
        {
          ...base.kpis[3],
          value: `${avgJeda}m`,
          delta: "Batas 5m",
          compareLabel: `${tepatWaktuCount}/${withJeda.length} tepat jadwal`,
        },
      ],
    };
  }

  if (role === "danru") {
    const cleanCount = totalUnit - cekUlangCount;
    const cleanPercent =
      totalUnit > 0 ? Math.round((cleanCount / totalUnit) * 100) : 100;
    return {
      ...base,
      summaryLine: "Pantau catatan regu sebelum serah terima shift",
      rows: liveRows,
      gauge: {
        ...base.gauge,
        percent: cleanPercent,
        leftMetricValue: String(cleanCount),
        leftMetricBadge: `${cleanPercent}%`,
        rightMetricValue: String(cekUlangCount),
        rightMetricBadge: cekUlangCount > 0 ? "Selisih" : "Aman",
      },
      kpis: [
        {
          ...base.kpis[0],
          value: String(totalUnit),
          delta: `${dicatatCount} Baru`,
          compareLabel: `${siapCount} siap diperiksa`,
        },
        {
          ...base.kpis[1],
          value: totalPax.toLocaleString("id-ID"),
          delta: `${cleanPercent}% Bersih`,
          compareLabel: "Penumpang regu",
        },
        {
          ...base.kpis[2],
          value: String(cekUlangCount),
          delta: cekUlangCount > 0 ? "Selisih" : "Nihil",
          deltaDirection: cekUlangCount > 0 ? "down" : "flat",
          compareLabel: cekUlangCount > 0 ? "Cek sebelum serah terima" : "Siap serah terima",
        },
        base.kpis[3],
      ],
    };
  }

  if (role === "staf_terminal") {
    const waitingCount = siapCount + dicatatCount;
    const checkedPercent =
      totalUnit > 0 ? Math.round((diperiksaCount / totalUnit) * 100) : 0;
    return {
      ...base,
      summaryLine: "Verifikasi catatan shift dan siapkan laporan UPTAJ",
      rows: liveRows,
      gauge: {
        ...base.gauge,
        percent: checkedPercent,
        leftMetricValue: String(diperiksaCount),
        leftMetricBadge: `${checkedPercent}%`,
        rightMetricValue: String(waitingCount),
        rightMetricBadge: "Menunggu",
      },
      kpis: [
        {
          ...base.kpis[0],
          value: String(diperiksaCount),
          delta: `${checkedPercent}%`,
          compareLabel: `Dari ${totalUnit} catatan`,
        },
        {
          ...base.kpis[1],
          value: String(waitingCount),
          delta: waitingCount > 0 ? "Antrean" : "Kosong",
          compareLabel: "Menunggu verifikasi",
        },
        {
          ...base.kpis[2],
          value: String(cekUlangCount),
          delta: "Dikembalikan",
          deltaDirection: cekUlangCount > 0 ? "down" : "flat",
          compareLabel: "Perlu perbaikan",
        },
        {
          ...base.kpis[3],
          value: totalPax.toLocaleString("id-ID"),
          delta: `${master.trayek.length} Rute`,
          compareLabel: "Siap ekspor UPTAJ",
        },
      ],
    };
  }

  if (role === "pengawas_pimpinan") {
    return {
      ...base,
      summaryLine: "Pantau trafik terminal, disiplin rute, dan sanksi langsung",
      rows: liveRows,
      gauge: {
        ...base.gauge,
        percent: persenTepat,
        leftMetricValue: totalPax.toLocaleString("id-ID"),
        leftMetricBadge: `${totalUnit} Unit`,
        rightMetricValue: String(sanksiAktifCount),
        rightMetricBadge: "1-7 Hari",
      },
      kpis: [
        {
          ...base.kpis[0],
          value: totalPax.toLocaleString("id-ID"),
          delta: `${totalUnit} Unit`,
          compareLabel: "Muatan hari ini",
        },
        {
          ...base.kpis[1],
          value: String(totalUnit),
          delta: `${master.trayek.length} Rute`,
          compareLabel: `${master.shelter.length} shelter aktif`,
        },
        {
          ...base.kpis[2],
          value: String(sanksiAktifCount),
          delta: `${violations.length} Temuan`,
          deltaDirection: sanksiAktifCount > 0 ? "down" : "flat",
          compareLabel: "Unit diskors",
        },
        {
          ...base.kpis[3],
          value: `${avgJeda}m`,
          delta: "Batas 5m",
          compareLabel: `${persenTepat}% patuh jeda`,
        },
      ],
    };
  }

  const activeUsers = users.filter((u) => u.aktif).length;
  const activeRep = replacements.filter((r) => r.status === "Aktif").length;
  const shelterFilled =
    users.length > 0 ? Math.min(100, Math.round((activeUsers / users.length) * 100)) : 100;

  return {
    ...base,
    summaryLine: "Kelola akun petugas, data master, dan pengganti shift",
    rows: liveRows,
    gauge: {
      ...base.gauge,
      percent: shelterFilled,
      leftMetricValue: String(activeUsers),
      leftMetricBadge: `${Object.keys(ROLE_LABELS).length} Peran`,
      rightMetricValue: String(activeRep),
      rightMetricBadge: activeRep > 0 ? "Aktif" : "Nihil",
    },
    kpis: [
      {
        ...base.kpis[0],
        value: String(activeUsers),
        delta: `${Object.keys(ROLE_LABELS).length} Peran`,
        compareLabel: `Dari ${users.length} akun`,
      },
      {
        ...base.kpis[1],
        value: String(master.armada.length),
        delta: `${master.trayek.length} Rute`,
        compareLabel: "Armada terdaftar",
      },
      {
        ...base.kpis[2],
        value: String(activeRep),
        delta: activeRep > 0 ? "Aktif" : "Nihil",
        deltaDirection: activeRep > 0 ? "down" : "flat",
        compareLabel: "Pengganti hari ini",
      },
      {
        ...base.kpis[3],
        value: `${master.shelter.length} / 2`,
        delta: "Aktif",
        compareLabel: "Jalur umum dan khusus",
      },
    ],
  };
}

function BerandaContent({ user }: { user: SijakUser }) {
  const [searchQuery, setSearchQuery] = useState("");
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
  const master = useSyncExternalStore(
    subscribeSijakStore,
    getMasterData,
    getServerMaster
  );
  const users = useSyncExternalStore(
    subscribeSijakStore,
    getManagedUsers,
    getServerUsers
  );
  const replacements = useSyncExternalStore(
    subscribeSijakStore,
    getShiftReplacements,
    getServerReplacements
  );

  const content = useMemo(
    () =>
      buildLiveBerandaContent(
        user.role,
        departures,
        violations,
        master,
        users,
        replacements
      ),
    [user.role, departures, violations, master, users, replacements]
  );

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return content.rows;
    return content.rows.filter(
      (r) =>
        r.kode.toLowerCase().includes(query) ||
        r.trayek.toLowerCase().includes(query) ||
        r.shelter.toLowerCase().includes(query) ||
        r.status.toLowerCase().includes(query)
    );
  }, [content.rows, searchQuery]);

  const quickActions = MOBILE_QUICK_ACTIONS[user.role];

  const featuredKpi =
    content.kpis.find((k) => k.featured) ?? content.kpis[0];
  const secondaryKpis = content.kpis.filter((k) => k.id !== featuredKpi.id);
  const firstName = user.nama.split(" ")[0];

  return (
    <div className="space-y-4 sm:space-y-5 md:space-y-6">
      {/* Tampilan Mobile: Kartu Hero Dua-Lapis Terpadu + Tray Aksi Cepat */}
      <Reveal variant="drop" className="md:hidden">
        <div className="overflow-hidden rounded-2xl border border-umb-navy/15 bg-surface shadow-[0_12px_30px_-14px_rgba(2,44,104,0.28)]">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#022C68] via-[#03367D] to-[#0548A3] px-4.5 pt-4 pb-4.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
            {/* Aksen lengkung geometris tipis (matte, tanpa glow blur) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-14 size-44 rounded-full border border-white/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 -right-8 size-32 rounded-full border border-white/10"
            />

            <div className="relative flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-white/75">
                  Halo, {firstName}
                </p>
                <p className="truncate text-sm font-bold tracking-tight text-white">
                  {ROLE_LABELS[user.role]}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
                <span className="size-1.5 rounded-full bg-umb-cyan" />
                {user.shift ? `Shift ${user.shift.split(" ")[1]}` : "Aktif"}
              </span>
            </div>

            <div className="relative mt-3.5 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-white/75">
                  {featuredKpi.label}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="text-[34px] leading-none font-extrabold tracking-tight tabular-nums">
                    <AnimatedMetricText value={featuredKpi.value} />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/12 px-2 py-0.5 text-[10px] font-bold text-[#BAE6FD]">
                    {featuredKpi.deltaDirection === "up" && (
                      <TrendingUp className="size-2.5" />
                    )}
                    {featuredKpi.deltaDirection === "down" && (
                      <TrendingDown className="size-2.5" />
                    )}
                    {featuredKpi.delta}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-white/75">
                  {featuredKpi.compareLabel}
                </p>
              </div>

              <div className="min-w-[104px] shrink-0 rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-right">
                <p className="text-[10px] font-medium text-white/75">
                  {content.gauge.centerLabel}
                </p>
                <p className="mt-0.5 text-lg font-extrabold tracking-tight text-white tabular-nums">
                  {content.gauge.percent}%
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    style={{ width: `${content.gauge.percent}%` }}
                    className="h-full rounded-full bg-umb-cyan"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-line/60 bg-surface px-2.5 py-2.5">
            <div className="grid grid-cols-4 gap-1.5">
              {quickActions.map((act, idx) => (
                <Link
                  key={act.href}
                  href={act.href}
                  prefetch={true}
                  className="flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-1.5 text-center transition-[background-color,transform] duration-150 hover:bg-surface-muted active:scale-[0.97] motion-reduce:transform-none motion-reduce:transition-none"
                >
                  <div
                    className={`flex size-10 items-center justify-center rounded-xl transition-transform duration-150 ${
                      idx === 0
                        ? "bg-umb-navy text-white shadow-[0_6px_14px_-4px_rgba(2,44,104,0.45)]"
                        : "border border-line bg-background text-umb-navy"
                    }`}
                  >
                    <QuickActionIcon iconKey={act.icon} className="size-4" />
                  </div>
                  <span className="w-full truncate text-[11px] font-semibold tracking-tight text-foreground">
                    {act.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </Reveal>

      {/* Kartu KPI Sekunder khusus Mobile (2 kolom + 1 kartu melebar rapi) */}
      <section aria-label="Metrik ringkas mobile" className="md:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          {secondaryKpis.map((kpi, idx) => {
            const isFullWidth =
              secondaryKpis.length === 3 && idx === secondaryKpis.length - 1;
            return (
              <Reveal
                key={kpi.id}
                variant="pop"
                delay={idx * 25}
                className={isFullWidth ? "col-span-2" : ""}
              >
                <Card className="h-full border border-line bg-surface py-3.5 shadow-xs ring-0">
                  <CardContent
                    className={`px-3.5 ${
                      isFullWidth
                        ? "flex items-center justify-between gap-3"
                        : "flex flex-col justify-between gap-2"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-muted-foreground">
                          {kpi.label}
                        </p>
                        <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                          <span className="text-xl font-extrabold tracking-tight text-foreground tabular-nums">
                            <AnimatedMetricText value={kpi.value} />
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              kpi.deltaDirection === "up"
                                ? "bg-accent text-umb-navy"
                                : kpi.deltaDirection === "down"
                                  ? "bg-destructive/10 text-destructive"
                                  : "bg-surface-muted text-muted-foreground"
                            }`}
                          >
                            {kpi.delta}
                          </span>
                        </div>
                      </div>
                      {!isFullWidth && <KpiIcon icon={kpi.icon} />}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[11px] text-muted-foreground">
                        {kpi.compareLabel}
                      </p>
                      {isFullWidth && <KpiIcon icon={kpi.icon} />}
                    </div>
                  </CardContent>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Header & 4 Kartu KPI khusus Tablet/Desktop */}
      <Reveal variant="drop" className="hidden md:block">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              Ringkasan Hari Ini
            </h2>
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {ROLE_LABELS[user.role]}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={content.secondaryCtaHref}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-foreground transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{content.secondaryCtaLabel}</span>
            </Link>

            <Link
              href={content.primaryCtaHref}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-umb-navy px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-umb-navy-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-3.5" />
              <span>{content.primaryCtaLabel}</span>
            </Link>
          </div>
        </div>
      </Reveal>

      <section
        aria-label="Indikator kinerja utama"
        className="hidden md:block"
      >
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {content.kpis.map((kpi, idx) => (
            <Reveal
              key={kpi.id}
              variant="pop"
              delay={idx * 30}
              className="h-full"
            >
              <Card
                className={`h-full gap-2 py-4 shadow-2xs ring-0 transition-colors duration-150 ${
                  kpi.featured
                    ? "border-umb-navy bg-umb-navy text-white"
                    : "border border-line bg-surface text-foreground hover:border-slate-300"
                }`}
              >
                <CardContent className="flex flex-col justify-between gap-3 px-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className={`truncate text-xs font-semibold ${
                          kpi.featured
                            ? "text-white/85"
                            : "text-muted-foreground"
                        }`}
                      >
                        {kpi.label}
                      </p>

                      <div className="mt-2 flex flex-wrap items-baseline gap-2">
                        <span className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                          <AnimatedMetricText
                            value={kpi.value}
                            delay={idx * 30}
                          />
                        </span>

                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            kpi.featured
                              ? "bg-white/15 text-white"
                              : kpi.deltaDirection === "up"
                                ? "bg-accent text-umb-navy"
                                : kpi.deltaDirection === "down"
                                  ? "bg-destructive/10 text-destructive"
                                  : "bg-surface-muted text-muted-foreground"
                          }`}
                        >
                          {kpi.deltaDirection === "up" && (
                            <TrendingUp className="size-2.5" />
                          )}
                          {kpi.deltaDirection === "down" && (
                            <TrendingDown className="size-2.5" />
                          )}
                          {kpi.delta}
                        </span>
                      </div>
                    </div>

                    <KpiIcon icon={kpi.icon} featured={kpi.featured} />
                  </div>

                  <p
                    className={`text-[11px] font-medium ${
                      kpi.featured ? "text-white/75" : "text-muted-foreground"
                    }`}
                  >
                    {kpi.compareLabel}
                  </p>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Grafik Batang + Segmented Gauge */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <BerandaBarChart
            title={content.chartTitle}
            todayData={content.chartSeriesToday}
            weekData={content.chartSeriesWeek}
          />
        </div>

        <div className="lg:col-span-5">
          <BerandaSegmentedGauge
            gauge={content.gauge}
            href={content.primaryCtaHref}
          />
        </div>
      </section>

      {/* Daftar Catatan Terbaru: List Kartu di Mobile, Tabel di Desktop */}
      <Reveal delay={90}>
        <Card className="gap-3 border border-line bg-surface py-4 shadow-2xs ring-0 sm:py-5">
          <CardHeader className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-bold text-foreground">
                {content.tableTitle}
              </CardTitle>
              <Link
                href={content.tableHref}
                className="inline-flex items-center gap-1 text-xs font-bold text-umb-navy sm:hidden"
              >
                <span>Semua</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nopol, rute, shelter..."
                  aria-label="Cari catatan terbaru"
                  className="h-10 rounded-full border-line bg-surface-muted/60 pl-9 text-xs transition-colors focus-visible:bg-surface sm:h-9"
                />
              </div>

              <Link
                href={content.tableHref}
                className="hidden h-9 items-center gap-1 rounded-full border border-line bg-surface px-3.5 text-xs font-semibold text-foreground transition-[background-color,transform] duration-150 hover:-translate-y-px hover:bg-surface-muted active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
              >
                <span>Lihat semua</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </CardHeader>

          <CardContent className="px-4 sm:px-5">
            {/* List Kartu Mobile (tanpa scroll horizontal) */}
            <div className="space-y-2.5 md:hidden">
              {filteredRows.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line py-6 text-center text-xs text-muted-foreground">
                  Belum ada catatan yang cocok dengan pencarian Anda.
                </p>
              ) : (
                filteredRows.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-background/70 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-umb-navy">
                        <Bus className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-extrabold text-foreground tabular-nums">
                            {row.kode}
                          </span>
                          <span className="shrink-0 text-[11px] font-bold text-umb-navy">
                            {row.trayek}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {row.shelter} &middot; {row.jam}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs font-extrabold text-foreground tabular-nums">
                        {row.penumpang}
                      </span>
                      <DepartureStatusBadge status={row.status} />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Tabel Desktop */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    <th className="py-2.5 pr-3">Armada</th>
                    <th className="px-3 py-2.5">Rute</th>
                    <th className="px-3 py-2.5">Shelter</th>
                    <th className="px-3 py-2.5">Jam</th>
                    <th className="px-3 py-2.5 text-right">Penumpang</th>
                    <th className="py-2.5 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-surface-muted/40"
                    >
                      <td className="py-3.5 pr-3 font-bold text-foreground tabular-nums">
                        {row.kode}
                      </td>
                      <td className="px-3 py-3.5 font-semibold text-umb-navy">
                        {row.trayek}
                      </td>
                      <td className="px-3 py-3.5 text-muted-foreground">
                        {row.shelter}
                      </td>
                      <td className="px-3 py-3.5 text-muted-foreground tabular-nums">
                        {row.jam}
                      </td>
                      <td className="px-3 py-3.5 text-right font-bold text-foreground tabular-nums">
                        {row.penumpang}
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <DepartureStatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}

                  {filteredRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-6 text-center text-xs text-muted-foreground"
                      >
                        Belum ada catatan yang cocok dengan pencarian Anda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}

export default function BerandaPage() {
  const user = usePortalUser();
  if (!user) return null;
  return <BerandaContent user={user} />;
}
