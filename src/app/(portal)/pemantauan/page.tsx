"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, FileSpreadsheet } from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ZONA_LABELS,
  getDepartures,
  getMasterData,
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
    totalArmada > 0 ? (totalPenumpang / totalArmada).toFixed(1).replace(".", ",") : "0";
  const withJeda = filtered.filter((d) => d.jedaMenit !== null);
  const tepatWaktu = withJeda.filter((d) => (d.jedaMenit ?? 99) <= 5).length;
  const persenTepat =
    withJeda.length > 0 ? Math.round((tepatWaktu / withJeda.length) * 100) : 0;
  const sanksiAktif = violations.filter(
    (v) => v.statusSanksi === "Sanksi Aktif"
  ).length;

  const trayekBreakdown = useMemo(() => {
    return master.trayek.map((t) => {
      const items = filtered.filter((d) => d.trayekKode === t.kode);
      const pax = items.reduce((s, i) => s + i.jumlahPenumpang, 0);
      const avgJeda =
        items.length > 0
          ? (
              items.reduce((s, i) => s + (i.jedaMenit ?? 5), 0) / items.length
            ).toFixed(1)
          : "-";
      return {
        kode: t.kode,
        rute: t.rute,
        ritase: items.length,
        penumpang: pax,
        avgJeda,
      };
    });
  }, [master.trayek, filtered]);

  const maxTrayekPax = Math.max(
    ...trayekBreakdown.map((t) => t.penumpang),
    10
  );

  const shelterBreakdown = useMemo(() => {
    return master.shelter.map((s) => {
      const items = filtered.filter((d) => d.shelterNama === s.nama);
      const pax = items.reduce((sum, i) => sum + i.jumlahPenumpang, 0);
      const selisihCount = items.filter((i) => i.status === "Cek Ulang").length;
      return {
        nama: s.nama,
        zona: s.defaultZona,
        ritase: items.length,
        penumpang: pax,
        rataRata: items.length > 0 ? (pax / items.length).toFixed(1) : "0",
        selisihCount,
      };
    });
  }, [master.shelter, filtered]);

  return (
    <div className="space-y-5">
      <Reveal variant="drop">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              Dasbor Pemantauan
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Data terhitung langsung dari catatan hari berjalan dan temuan
              lapangan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 min-[390px]:grid-cols-2 sm:flex sm:items-center">
            <SijakDropdown<ZonaFilter>
              size="sm"
              align="right"
              value={zonaFilter}
              onChange={setZonaFilter}
              options={ZONA_OPTIONS}
              ariaLabel="Saring pemantauan per zona jalur"
              className="w-full sm:w-52"
            />

            <Link
              href="/pelanggaran"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-umb-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-umb-navy-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:rounded-xl"
            >
              <AlertTriangle className="size-3.5" />
              Catat Pelanggaran
            </Link>
          </div>
        </div>
      </Reveal>

      {/* 4 Metrik Pemantauan Live */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Reveal variant="pop" delay={40}>
          <Card className="gap-1 border-transparent bg-umb-navy py-4 text-white shadow-xs ring-0">
            <CardContent className="px-4 sm:px-5">
              <p className="text-xs font-semibold text-white/80">
                Keberangkatan
              </p>
              <p className="mt-1.5 text-2xl font-extrabold tabular-nums sm:text-3xl">
                <AnimatedMetricText value={String(totalArmada)} />
              </p>
              <p className="mt-1 text-[11px] text-white/75">
                Pembanding kemarin: 5 armada (contoh)
              </p>
            </CardContent>
          </Card>
        </Reveal>

        <Reveal variant="pop" delay={100}>
          <Card className="gap-1 border border-line bg-surface py-4 shadow-xs ring-0">
            <CardContent className="px-4 sm:px-5">
              <p className="text-xs font-semibold text-muted-foreground">
                Total Penumpang
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-foreground tabular-nums sm:text-3xl">
                <AnimatedMetricText value={String(totalPenumpang)} />
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Rata-rata {rataRataPax} orang/unit
              </p>
            </CardContent>
          </Card>
        </Reveal>

        <Reveal variant="pop" delay={160}>
          <Card className="gap-1 border border-line bg-surface py-4 shadow-xs ring-0">
            <CardContent className="px-4 sm:px-5">
              <p className="text-xs font-semibold text-muted-foreground">
                Patuh Jeda 5 Menit
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-umb-navy tabular-nums sm:text-3xl">
                <AnimatedMetricText value={`${persenTepat}%`} />
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {tepatWaktu} dari {withJeda.length} armada tepat jadwal
              </p>
            </CardContent>
          </Card>
        </Reveal>

        <Reveal variant="pop" delay={220}>
          <Card className="gap-1 border border-line bg-surface py-4 shadow-xs ring-0">
            <CardContent className="px-4 sm:px-5">
              <p className="text-xs font-semibold text-muted-foreground">
                Sanksi Aktif
              </p>
              <p
                className={`mt-1.5 text-2xl font-extrabold tabular-nums sm:text-3xl ${
                  sanksiAktif > 0 ? "text-destructive" : "text-foreground"
                }`}
              >
                <AnimatedMetricText value={String(sanksiAktif)} />
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Total {violations.length} temuan tercatat
              </p>
            </CardContent>
          </Card>
        </Reveal>
      </div>

      {/* Perbandingan per Trayek & Kepadatan per Shelter */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Reveal delay={180} className="lg:col-span-6">
          <Card className="h-full gap-4 border border-line bg-surface py-5 shadow-xs ring-0">
            <CardHeader className="flex flex-row items-center justify-between gap-2 px-5">
              <div>
                <CardTitle className="text-base font-bold text-foreground">
                  Beban per Rute Pulogadung
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  7 rute Jaklingko aktif hari berjalan
                </p>
              </div>
              <Badge variant="secondary" className="text-[11px]">
                Target 5 mnt
              </Badge>
            </CardHeader>

            <CardContent className="space-y-3.5 px-5">
              {trayekBreakdown.map((item) => {
                const barWidth =
                  item.penumpang > 0
                    ? Math.max(8, Math.round((item.penumpang / maxTrayekPax) * 100))
                    : 0;
                return (
                  <div key={item.kode} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-umb-navy">
                          {item.kode}
                        </span>
                        <span className="ml-2 truncate text-muted-foreground">
                          {item.rute}
                        </span>
                      </div>
                      <span className="shrink-0 font-bold text-foreground tabular-nums">
                        {item.penumpang} org ({item.ritase}x)
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        style={{ width: `${barWidth}%` }}
                        className="h-full rounded-full bg-umb-navy transition-all duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={240} className="lg:col-span-6">
          <Card className="flex h-full flex-col justify-between gap-4 border border-line bg-surface py-5 shadow-xs ring-0">
            <div>
              <CardHeader className="flex flex-row items-center justify-between gap-2 px-5">
                <div>
                  <CardTitle className="text-base font-bold text-foreground">
                    Rekap per Shelter & Zona
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Pemantauan pemisahan jalur khusus dan jalur umum
                  </p>
                </div>
              </CardHeader>

              <CardContent className="mt-3 px-5">
                {/* Kartu Shelter khusus Mobile */}
                <div className="space-y-2.5 md:hidden">
                  {shelterBreakdown.map((sh) => (
                    <div
                      key={sh.nama}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-background/70 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-foreground">
                          {sh.nama}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {ZONA_LABELS[sh.zona]} &middot; {sh.ritase} ritase
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-extrabold text-umb-navy tabular-nums">
                          {sh.penumpang} org
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          Rata-rata {sh.rataRata}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tabel Shelter Desktop */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        <th className="py-2 pr-2">Shelter</th>
                        <th className="px-2 py-2">Zona</th>
                        <th className="px-2 py-2 text-right">Ritase</th>
                        <th className="px-2 py-2 text-right">Penumpang</th>
                        <th className="py-2 pl-2 text-right">Rata-rata</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {shelterBreakdown.map((sh) => (
                        <tr key={sh.nama}>
                          <td className="py-3 pr-2 font-bold text-foreground">
                            {sh.nama}
                          </td>
                          <td className="px-2 py-3 text-muted-foreground">
                            {ZONA_LABELS[sh.zona]}
                          </td>
                          <td className="px-2 py-3 text-right font-semibold tabular-nums">
                            {sh.ritase}
                          </td>
                          <td className="px-2 py-3 text-right font-bold text-umb-navy tabular-nums">
                            {sh.penumpang}
                          </td>
                          <td className="py-3 pl-2 text-right text-muted-foreground tabular-nums">
                            {sh.rataRata} org
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </div>

            <div className="border-t border-line px-5 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  Perlu bahan evaluasi pimpinan dalam Excel atau PDF?
                </span>
                <Link
                  href="/laporan"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-umb-navy hover:underline"
                >
                  <FileSpreadsheet className="size-3.5" />
                  <span>Unduh Laporan UPTAJ</span>
                  <ArrowRight className="size-3.5" />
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
