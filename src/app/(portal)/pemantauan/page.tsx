"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, FileSpreadsheet } from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import { Reveal } from "@/components/sijak/motion-primitives";
import { MobileSummaryCard } from "@/components/sijak/mobile-summary-card";
import { PortalKpiGrid } from "@/components/sijak/portal-kpi-grid";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RoleKpiCard } from "@/lib/beranda-data";
import {
  ZONA_LABELS,
  computePunctualityStats,
  getDepartures,
  getMasterData,
  getPassengerLoadLevel,
  getViolations,
} from "@/lib/sijak-store";
import type { ZonaJalur } from "@/types/sijak";

type ZonaFilter = "semua" | ZonaJalur;

const ZONA_OPTIONS: DropdownOption<ZonaFilter>[] = [
  { value: "semua", label: "Semua Zona Jalur" },
  { value: "jalur_khusus", label: "Jalur Khusus Terminal" },
  { value: "jalur_umum", label: "Jalur Umum" },
];

function PemantauanContent() {
  const [zonaFilter, setZonaFilter] = useState<ZonaFilter>("semua");
  const [mobileTab, setMobileTab] = useState<"rute" | "shelter">("rute");
  const departures = useMemo(() => getDepartures(), []);
  const master = useMemo(() => getMasterData(), []);
  const violations = useMemo(() => getViolations(), []);

  const filtered = useMemo(() => {
    if (zonaFilter === "semua") return departures;
    return departures.filter((d) => d.zona === zonaFilter);
  }, [departures, zonaFilter]);

  const totalArmada = filtered.length;
  const totalPenumpang = filtered.reduce((sum, d) => sum + d.jumlahPenumpang, 0);
  const rataRataPax =
    totalArmada > 0 ? String(Math.round(totalPenumpang / totalArmada)) : "0";
  const punctuality = computePunctualityStats(filtered, master.trayek);
  const tepatWaktu = punctuality.onTimeCount;
  const persenTepat = punctuality.onTimePercent;
  const measuredCount = punctuality.measuredCount;
  const sanksiAktif = violations.filter(
    (v) => v.statusSanksi === "Sanksi Aktif"
  ).length;

  const trayekBreakdown = useMemo(() => {
    return master.trayek.map((t) => {
      const items = filtered.filter((d) => d.trayekKode === t.kode);
      const pax = items.reduce((s, i) => s + i.jumlahPenumpang, 0);
      const measured = items.filter((i) => i.jedaMenit !== null);
      const avgJeda =
        measured.length > 0
          ? (
              measured.reduce((s, i) => s + (i.jedaMenit ?? 0), 0) /
              measured.length
            ).toFixed(1)
          : "-";
      return {
        kode: t.kode,
        rute: t.rute,
        keberangkatan: items.length,
        penumpang: pax,
        avgJeda,
      };
    });
  }, [master.trayek, filtered]);

  const maxTrayekPax = Math.max(
    ...trayekBreakdown.map((t) => t.penumpang),
    10
  );

  const desktopKpis: RoleKpiCard[] = [
    {
      id: "pemantauan-pax",
      label: "Total Penumpang",
      value: totalPenumpang.toLocaleString("id-ID"),
      delta: `${totalArmada} Unit`,
      deltaDirection: "up",
      compareLabel: "Muatan terpantau hari ini",
      featured: true,
      icon: "users",
    },
    {
      id: "pemantauan-armada",
      label: "Keberangkatan",
      value: String(totalArmada),
      delta: `${master.trayek.length} Rute`,
      deltaDirection: "up",
      compareLabel: `${master.shelter.length} shelter aktif`,
      icon: "bus",
    },
    {
      id: "pemantauan-sanksi",
      label: "Sanksi Aktif",
      value: String(sanksiAktif),
      delta: `${violations.length} Temuan`,
      deltaDirection: sanksiAktif > 0 ? "down" : "flat",
      compareLabel: "Unit diskors",
      icon: "alert",
    },
    {
      id: "pemantauan-jeda",
      label: "Patuh Jeda 5 Menit",
      value: `${persenTepat}%`,
      delta: "Batas 5m",
      deltaDirection: "flat",
      compareLabel: `${tepatWaktu}/${measuredCount} tepat jadwal`,
      icon: "clock",
    },
  ];

  const shelterBreakdown = useMemo(() => {
    return master.shelter.map((s) => {
      const items = filtered.filter((d) => d.shelterNama === s.nama);
      const pax = items.reduce((sum, i) => sum + i.jumlahPenumpang, 0);
      const avgNum = items.length > 0 ? Math.round(pax / items.length) : 0;
      const selisihCount = items.filter((i) => i.status === "Cek Ulang").length;
      return {
        nama: s.nama,
        zona: s.defaultZona,
        keberangkatan: items.length,
        penumpang: pax,
        rataRata: String(avgNum),
        loadLabel:
          items.length > 0 ? getPassengerLoadLevel(avgNum).label : "-",
        selisihCount,
      };
    });
  }, [master.shelter, filtered]);

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <Reveal variant="drop">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <p className="hidden text-xs text-muted-foreground sm:block sm:text-sm">
            <strong className="font-bold text-foreground tabular-nums">
              {totalArmada}
            </strong>{" "}
            unit terpantau &middot;{" "}
            <strong className="font-bold text-umb-navy tabular-nums">
              {persenTepat}%
            </strong>{" "}
            patuh jeda 5 mnt
          </p>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <SijakDropdown<ZonaFilter>
              size="sm"
              align="left"
              value={zonaFilter}
              onChange={setZonaFilter}
              options={ZONA_OPTIONS}
              ariaLabel="Saring pemantauan per zona jalur"
              className="min-w-0 flex-1 sm:w-52 sm:flex-none"
            />

            <Link
              href="/pelanggaran"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-umb-navy px-3.5 text-xs font-semibold text-white transition-colors hover:bg-umb-navy-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:px-4"
            >
              <AlertTriangle className="size-3.5 shrink-0" />
              <span className="sm:hidden">Pelanggaran</span>
              <span className="hidden sm:inline">Catat Pelanggaran</span>
            </Link>
          </div>
        </div>
      </Reveal>

      <MobileSummaryCard
        eyebrow="Keberangkatan Hari Ini"
        metric={String(totalArmada)}
        metricSuffix={
          <span className="text-[11px] font-medium text-white/80">
            {master.trayek.length} rute
          </span>
        }
        gaugeLabel="Patuh Jeda 5m"
        gaugePercent={persenTepat}
        stats={[
          { label: "Penumpang", value: String(totalPenumpang) },
          {
            label: "Rata-rata",
            value: (
              <>
                {rataRataPax}{" "}
                <span className="text-[11px] font-semibold">org</span>
              </>
            ),
            tone: "navy",
          },
          {
            label: "Sanksi Aktif",
            value: String(sanksiAktif),
            tone: sanksiAktif > 0 ? "destructive" : "default",
          },
        ]}
      />

      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("rute")}
          className={`min-h-10 rounded-xl px-3 text-xs font-semibold transition-colors ${
            mobileTab === "rute"
              ? "bg-umb-navy text-white"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Per Rute ({trayekBreakdown.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("shelter")}
          className={`min-h-10 rounded-xl px-3 text-xs font-semibold transition-colors ${
            mobileTab === "shelter"
              ? "bg-umb-navy text-white"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Per Shelter ({shelterBreakdown.length})
        </button>
      </div>

      <PortalKpiGrid
        items={desktopKpis}
        ariaLabel="Indikator pemantauan utama"
      />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <Reveal
          delay={90}
          className={`min-w-0 lg:col-span-6 ${
            mobileTab === "rute" ? "block" : "hidden lg:block"
          }`}
        >
          <Card className="flex h-full flex-col justify-between gap-4 overflow-hidden border border-line bg-surface py-4 shadow-2xs ring-0 sm:py-5">
            <div>
              <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 sm:px-5">
                <CardTitle className="truncate text-base font-bold text-foreground">
                  Beban per Rute
                </CardTitle>
                <span className="shrink-0 rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  Target jeda 5 mnt
                </span>
              </CardHeader>

              <CardContent className="mt-3.5 space-y-3 px-4 sm:px-5">
                {trayekBreakdown.map((item) => {
                  const isActive = item.keberangkatan > 0;
                  const barWidth =
                    item.penumpang > 0
                      ? Math.max(8, Math.round((item.penumpang / maxTrayekPax) * 100))
                      : 0;
                  return (
                    <div
                      key={item.kode}
                      className={`space-y-1.5 ${!isActive ? "opacity-55" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-2.5 text-xs">
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="shrink-0 whitespace-nowrap rounded-md bg-accent px-1.5 py-0.5 text-[11px] font-bold text-umb-navy tabular-nums">
                            {item.kode}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-muted-foreground">
                            {item.rute}
                          </span>
                        </div>
                        <span className="shrink-0 whitespace-nowrap tabular-nums">
                          <strong className="font-bold text-foreground">
                            {item.penumpang} org
                          </strong>{" "}
                          <span className="text-[11px] text-muted-foreground">
                            &middot; {item.keberangkatan}x
                          </span>
                        </span>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          style={{ width: `${barWidth}%` }}
                          className="h-full rounded-full bg-umb-navy transition-[width] duration-200 motion-reduce:transition-none"
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </div>

            <div className="border-t border-line px-4 pt-3 text-[11px] text-muted-foreground sm:px-5">
              {trayekBreakdown.filter((t) => t.keberangkatan > 0).length} dari{" "}
              {trayekBreakdown.length} rute beroperasi pada filter aktif
            </div>
          </Card>
        </Reveal>

        <Reveal
          delay={120}
          className={`min-w-0 lg:col-span-6 ${
            mobileTab === "shelter" ? "block" : "hidden lg:block"
          }`}
        >
          <Card className="flex h-full flex-col justify-between gap-4 overflow-hidden border border-line bg-surface py-4 shadow-2xs ring-0 sm:py-5">
            <div>
              <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 sm:px-5">
                <CardTitle className="truncate text-base font-bold text-foreground">
                  Rekap per Shelter
                </CardTitle>
                <span className="shrink-0 rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {shelterBreakdown.length} pos
                </span>
              </CardHeader>

              <CardContent className="mt-3 px-4 sm:px-5">
                <div className="divide-y divide-line md:hidden">
                  {shelterBreakdown.map((sh) => (
                    <div
                      key={sh.nama}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-foreground">
                          {sh.nama}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {ZONA_LABELS[sh.zona]} &middot; {sh.keberangkatan}{" "}
                          keberangkatan
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="whitespace-nowrap text-xs font-extrabold text-umb-navy tabular-nums">
                          {sh.penumpang} org
                        </p>
                        <p className="whitespace-nowrap text-[11px] text-muted-foreground tabular-nums">
                          Rata-rata {sh.rataRata} org
                          {sh.loadLabel !== "-" ? ` · ${sh.loadLabel}` : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        <th className="py-2 pr-3">Shelter & Jalur</th>
                        <th className="px-2 py-2 text-right whitespace-nowrap">
                          Berangkat
                        </th>
                        <th className="px-2 py-2 text-right whitespace-nowrap">
                          Penumpang
                        </th>
                        <th className="py-2 pl-2 text-right whitespace-nowrap">
                          Rata-rata
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {shelterBreakdown.map((sh) => (
                        <tr
                          key={sh.nama}
                          className="transition-colors hover:bg-surface-muted/40"
                        >
                          <td className="py-3 pr-3">
                            <p className="whitespace-nowrap font-bold text-foreground">
                              {sh.nama}
                            </p>
                            <p className="mt-0.5 whitespace-nowrap text-[11px] text-muted-foreground">
                              {ZONA_LABELS[sh.zona]}
                            </p>
                          </td>
                          <td className="px-2 py-3 text-right whitespace-nowrap font-semibold text-foreground tabular-nums">
                            {sh.keberangkatan}x
                          </td>
                          <td className="px-2 py-3 text-right whitespace-nowrap font-bold text-umb-navy tabular-nums">
                            {sh.penumpang} org
                          </td>
                          <td className="py-3 pl-2 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                            {sh.rataRata} org
                            {sh.loadLabel !== "-" ? ` · ${sh.loadLabel}` : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </div>

            <div className="border-t border-line px-4 pt-3 sm:px-5">
              <div className="flex items-center justify-end">
                <Link
                  href="/laporan"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-umb-navy hover:underline"
                >
                  <FileSpreadsheet className="size-3.5 shrink-0" />
                  <span>Unduh Laporan UPTAJ</span>
                  <ArrowRight className="size-3.5 shrink-0" />
                </Link>
              </div>
            </div>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}

export default function PemantauanPage() {
  const user = usePortalUser();
  if (!user) return null;
  return <PemantauanContent />;
}
