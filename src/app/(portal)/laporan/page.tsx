"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  FileSpreadsheet,
  History,
  Printer,
  Send,
} from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import { MobileSummaryCard } from "@/components/sijak/mobile-summary-card";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import {
  DepartureStatusBadge,
  SanctionStatusBadge,
} from "@/components/sijak/status-badge";
import { StatusAlertBanner } from "@/components/sijak/status-alert-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ZONA_LABELS,
  formatTanggalId,
  getDepartures,
  getMasterData,
  getTodayIsoDate,
  getUptajSubmissions,
  getViolations,
} from "@/lib/sijak-store";
import type {
  DepartureStatus,
  KeberangkatanRecord,
  PelanggaranRecord,
  SijakUser,
  UptajSubmission,
} from "@/types/sijak";

const STATUS_OPTIONS: DropdownOption[] = [
  { value: "Semua", label: "Semua Status" },
  { value: "Terkirim", label: "Terkirim ke UPTAJ" },
  { value: "Diperiksa", label: "Diperiksa (Siap Kirim)" },
  { value: "Siap Diperiksa", label: "Siap Diperiksa Staf" },
  { value: "Dicatat", label: "Dicatat Lapangan" },
  { value: "Cek Ulang", label: "Perlu Cek Ulang" },
];

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatTodayLabel(): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function formatFileDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function formatShortDateLabel(): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());
}

function LaporanContent({ user }: { user: SijakUser }) {
  const [departures] = useState<KeberangkatanRecord[]>(() => getDepartures());
  const [violations] = useState<PelanggaranRecord[]>(() => getViolations());
  const [submissions] = useState<UptajSubmission[]>(() =>
    getUptajSubmissions()
  );
  const [master] = useState(() => getMasterData());

  const [statusFilter, setStatusFilter] = useState<"Semua" | DepartureStatus>(
    "Semua"
  );
  const [trayekFilter, setTrayekFilter] = useState<string>("Semua");
  const [tanggalFilter, setTanggalFilter] = useState<string>("Semua");
  const [visibleCount, setVisibleCount] = useState(20);
  const [mobileTab, setMobileTab] = useState<"armada" | "pelanggaran" | "arsip">(
    "armada"
  );
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const todayIso = useMemo(() => getTodayIsoDate(), []);

  const dateOptions: DropdownOption[] = useMemo(() => {
    const uniqueDates = Array.from(
      new Set(departures.map((rec) => rec.tanggal ?? todayIso))
    ).sort((a, b) => b.localeCompare(a));
    return [
      { value: "Semua", label: "Semua Tanggal" },
      ...uniqueDates.map((iso) => ({
        value: iso,
        label: iso === todayIso ? `Hari Ini (${formatTanggalId(iso)})` : formatTanggalId(iso),
      })),
    ];
  }, [departures, todayIso]);

  const trayekOptions: DropdownOption[] = useMemo(
    () => [
      { value: "Semua", label: "Semua Rute" },
      ...master.trayek.map((t) => ({
        value: t.kode,
        label: t.kode,
        hint: t.rute,
      })),
    ],
    [master.trayek]
  );

  const filteredDepartures = useMemo(() => {
    return departures.filter((rec) => {
      if (statusFilter !== "Semua" && rec.status !== statusFilter) return false;
      if (trayekFilter !== "Semua" && rec.trayekKode !== trayekFilter) {
        return false;
      }
      if (
        tanggalFilter !== "Semua" &&
        (rec.tanggal ?? todayIso) !== tanggalFilter
      ) {
        return false;
      }
      return true;
    });
  }, [departures, statusFilter, trayekFilter, tanggalFilter, todayIso]);

  const totalArmada = filteredDepartures.length;
  const totalPenumpang = filteredDepartures.reduce(
    (sum, r) => sum + r.jumlahPenumpang,
    0
  );
  const totalTerkirim = filteredDepartures.filter(
    (r) => r.status === "Terkirim"
  ).length;
  const sentPercent =
    totalArmada > 0 ? Math.round((totalTerkirim / totalArmada) * 100) : 0;
  const totalSanksiAktif = violations.filter(
    (v) => v.statusSanksi === "Sanksi Aktif"
  ).length;

  const todayLabel = useMemo(() => formatTodayLabel(), []);
  const shortDateLabel = useMemo(() => formatShortDateLabel(), []);

  function handleExportCsv() {
    const headers = [
      "No",
      "Tanggal",
      "Jam Aktual",
      "Waktu Server",
      "Nopol Armada",
      "Rute",
      "Shelter",
      "Zona Jalur",
      "Jumlah Penumpang",
      "Status",
      "Petugas Pencatat",
    ];

    const rows = filteredDepartures.map((rec, index) => [
      index + 1,
      rec.tanggal ? formatTanggalId(rec.tanggal) : todayLabel,
      rec.jamAktual,
      rec.waktuServer,
      rec.armadaNopol,
      rec.trayekKode,
      rec.shelterNama,
      ZONA_LABELS[rec.zona],
      rec.jumlahPenumpang,
      rec.status,
      rec.dicatatOleh,
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((row) => row.map(escapeCsvCell).join(",")),
    ];

    // BOM UTF-8 agar Microsoft Excel membaca karakter dan pemisah dengan rapi
    const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const filename = `sijak-laporan-uptaj-${formatFileDateStamp()}.csv`;
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportMessage(
      `Berkas ${filename} berhasil diunduh (${filteredDepartures.length} baris data).`
    );
  }

  function handlePrintPdf() {
    setExportMessage(
      "Jendela cetak dibuka. Pilih Simpan sebagai PDF untuk menyimpan arsip resmi UPTAJ."
    );
    window.print();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-3.5 sm:space-y-5">
      <MobileSummaryCard
        variant="drop"
        className="no-print md:hidden"
        eyebrow={`Rekap UPTAJ · ${shortDateLabel}`}
        metric={String(totalArmada)}
        metricSuffix="unit tercatat"
        gaugeLabel="Terkirim"
        gaugePercent={sentPercent}
        stats={[
          {
            label: "Penumpang",
            value: String(totalPenumpang),
          },
          {
            label: "Terkirim",
            value: String(totalTerkirim),
            tone: "navy",
          },
          {
            label: "Sanksi Aktif",
            value: String(totalSanksiAktif),
            tone: totalSanksiAktif > 0 ? "destructive" : "default",
          },
        ]}
        footer={
          <div className="grid grid-cols-2 gap-2 border-t border-line bg-background/60 p-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
              disabled={filteredDepartures.length === 0}
              className="h-10 rounded-xl border-line bg-surface text-xs font-semibold text-foreground hover:bg-surface-muted"
            >
              <FileSpreadsheet className="mr-1.5 size-3.5 text-umb-navy" />
              Unduh CSV
            </Button>
            <Button
              type="button"
              onClick={handlePrintPdf}
              className="h-10 rounded-xl bg-umb-navy text-xs font-semibold text-white hover:bg-umb-navy-hover"
            >
              <Printer className="mr-1.5 size-3.5" />
              Cetak PDF
            </Button>
          </div>
        }
      />

      {exportMessage && (
        <StatusAlertBanner
          tone="success"
          message={exportMessage}
          className="no-print"
        />
      )}

      <div className="space-y-3 no-print md:hidden">
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1">
          <button
            type="button"
            onClick={() => setMobileTab("armada")}
            className={`min-h-10 rounded-xl px-2 text-xs font-semibold transition-colors ${
              mobileTab === "armada"
                ? "bg-umb-navy text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Armada ({filteredDepartures.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("pelanggaran")}
            className={`min-h-10 rounded-xl px-2 text-xs font-semibold transition-colors ${
              mobileTab === "pelanggaran"
                ? "bg-umb-navy text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Sanksi ({violations.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("arsip")}
            className={`min-h-10 rounded-xl px-2 text-xs font-semibold transition-colors ${
              mobileTab === "arsip"
                ? "bg-umb-navy text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Arsip ({submissions.length})
          </button>
        </div>

        {mobileTab === "armada" && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <SijakDropdown
                size="sm"
                value={statusFilter}
                onChange={(val) =>
                  setStatusFilter(val as "Semua" | DepartureStatus)
                }
                options={STATUS_OPTIONS}
                placeholder="Status"
                ariaLabel="Filter status laporan"
              />
              <SijakDropdown
                size="sm"
                align="right"
                value={trayekFilter}
                onChange={setTrayekFilter}
                options={trayekOptions}
                placeholder="Rute"
                ariaLabel="Filter rute laporan"
              />
            </div>
            {dateOptions.length > 2 && (
              <SijakDropdown
                size="sm"
                value={tanggalFilter}
                onChange={setTanggalFilter}
                options={dateOptions}
                placeholder="Semua Tanggal"
                ariaLabel="Filter tanggal laporan"
              />
            )}
          </div>
        )}

        <Card className="overflow-hidden rounded-2xl border border-line bg-surface py-0 shadow-2xs ring-0">
          <CardContent className="p-4">
            {mobileTab === "armada" &&
              (filteredDepartures.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Tidak ada data pada filter ini.
                </p>
              ) : (
                <>
                  <div className="divide-y divide-line">
                    {filteredDepartures.slice(0, visibleCount).map((rec) => (
                      <div key={rec.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-foreground tabular-nums">
                              {rec.armadaNopol}
                            </span>
                            <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold text-umb-navy">
                              {rec.trayekKode}
                            </span>
                          </div>
                          <DepartureStatusBadge status={rec.status} />
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span className="truncate">
                            {rec.shelterNama} &middot; {rec.jamAktual}
                          </span>
                          <span className="shrink-0 font-bold text-foreground tabular-nums">
                            {rec.jumlahPenumpang} org
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {filteredDepartures.length > visibleCount && (
                    <div className="mt-3 text-center">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setVisibleCount((prev) => prev + 20)}
                        className="h-9 rounded-full border-line bg-surface px-4 text-xs font-semibold text-umb-navy hover:bg-accent"
                      >
                        Muat {filteredDepartures.length - visibleCount} data
                        lagi
                      </Button>
                    </div>
                  )}
                </>
              ))}

            {mobileTab === "pelanggaran" &&
              (violations.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Nihil pelanggaran hari ini.
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {violations.map((v) => (
                    <div key={v.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-foreground tabular-nums">
                            {v.armadaNopol}
                          </span>
                          <span className="shrink-0 text-[11px] font-bold text-umb-navy">
                            {v.trayekKode}
                          </span>
                        </div>
                        <SanctionStatusBadge status={v.statusSanksi} />
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="truncate text-foreground">
                          {v.kategori}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {v.penetapanSanksi
                            ? `Skors ${v.lamaHariSanksi}h`
                            : v.waktuCatat}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {mobileTab === "arsip" && (
              <div className="space-y-3">
                {submissions.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Belum ada arsip terkirim.
                  </p>
                ) : (
                  <div className="divide-y divide-line">
                    {submissions.map((sub) => (
                      <div key={sub.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground tabular-nums">
                            {sub.tanggal} &middot; {sub.waktuKirim}
                          </span>
                          <span className="shrink-0 rounded-full bg-umb-navy px-2 py-0.5 text-[10px] font-semibold text-white">
                            Terkirim
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span className="truncate">{sub.pengirim}</span>
                          <span className="shrink-0 font-semibold text-foreground tabular-nums">
                            {sub.jumlahArmada} unit &middot;{" "}
                            {sub.totalPenumpang} org
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {(user.role === "staf_terminal" ||
                  user.role === "administrator") && (
                  <Link
                    href="/pemeriksaan"
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-background text-xs font-semibold text-umb-navy transition-colors hover:bg-accent"
                  >
                    <Send className="size-3.5" />
                    Kirim Batch di Pemeriksaan
                  </Link>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Reveal
        variant="drop"
        delay={0}
        className="no-print hidden md:block"
      >
        <Card className="rounded-2xl border-line bg-surface shadow-2xs">
          <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid flex-1 gap-2.5 sm:grid-cols-3 lg:max-w-xl">
              <SijakDropdown
                size="sm"
                value={statusFilter}
                onChange={(val) =>
                  setStatusFilter(val as "Semua" | DepartureStatus)
                }
                options={STATUS_OPTIONS}
                placeholder="Filter status"
                ariaLabel="Filter status laporan"
              />
              <SijakDropdown
                size="sm"
                value={trayekFilter}
                onChange={setTrayekFilter}
                options={trayekOptions}
                placeholder="Filter rute"
                ariaLabel="Filter rute laporan"
              />
              <SijakDropdown
                size="sm"
                value={tanggalFilter}
                onChange={setTanggalFilter}
                options={dateOptions}
                placeholder="Semua Tanggal"
                ariaLabel="Filter tanggal laporan"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Download className="h-3.5 w-3.5 text-umb-navy" />
                <span>
                  <strong className="tabular-nums text-foreground">
                    {filteredDepartures.length}
                  </strong>
                  /{departures.length} baris
                </span>
              </span>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportCsv}
                  disabled={filteredDepartures.length === 0}
                  className="h-10 rounded-full border-line bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-muted"
                >
                  <FileSpreadsheet className="mr-1.5 size-3.5 text-umb-navy" />
                  Unduh CSV
                </Button>
                <Button
                  type="button"
                  onClick={handlePrintPdf}
                  className="h-10 rounded-full bg-umb-navy px-4 text-xs font-semibold text-white hover:bg-umb-navy-hover"
                >
                  <Printer className="mr-1.5 size-3.5" />
                  Cetak PDF
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </Reveal>

      <Reveal variant="rise" delay={60} className="hidden md:block print:block">
        <Card className="rounded-2xl border-line bg-surface shadow-none print:border-none print:shadow-none">
          <CardHeader className="border-b border-line pb-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-umb-navy">
                  Dinas Perhubungan DKI Jakarta · Terminal Pulogadung
                </p>
                <CardTitle className="mt-1 text-lg font-bold text-foreground">
                  Laporan Rekap Operasional Jaklingko (Format UPTAJ)
                </CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Periode: {todayLabel} · Filter Status: {statusFilter} ·
                  Rute: {trayekFilter}
                </p>
              </div>
              <div className="hidden rounded-xl border border-line bg-background px-3.5 py-2 text-xs md:block print:block">
                <p className="font-semibold text-foreground">{user.nama}</p>
                <p className="text-muted-foreground">
                  {user.jabatan} · NIP {user.nip}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              <div className="rounded-xl border border-umb-navy bg-umb-navy p-3 text-white sm:p-3.5">
                <p className="text-[11px] text-white/80">Armada Rekap</p>
                <p className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">
                  <AnimatedMetricText value={String(totalArmada)} />
                </p>
              </div>
              <div className="rounded-xl border border-line bg-background p-3 sm:p-3.5">
                <p className="text-[11px] text-muted-foreground">
                  Total Penumpang
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                  <AnimatedMetricText value={String(totalPenumpang)} />
                </p>
              </div>
              <div className="rounded-xl border border-line bg-background p-3 sm:p-3.5">
                <p className="text-[11px] text-muted-foreground">
                  Status Terkirim
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-umb-navy sm:text-2xl">
                  <AnimatedMetricText value={String(totalTerkirim)} />
                </p>
              </div>
              <div className="rounded-xl border border-line bg-background p-3 sm:p-3.5">
                <p className="text-[11px] text-muted-foreground">
                  Sanksi Aktif
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-destructive sm:text-2xl">
                  <AnimatedMetricText value={String(totalSanksiAktif)} />
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-5">
            <div>
              <h2 className="mb-3 text-sm font-bold text-foreground">
                1. Rincian Keberangkatan Armada
              </h2>

              {filteredDepartures.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-background px-6 py-10 text-center">
                  <p className="text-sm font-semibold text-foreground">
                    Tidak ada catatan pada filter ini
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Pilih filter Semua Status atau Semua Rute untuk melihat
                    data lengkap.
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-line md:hidden print:hidden">
                    {filteredDepartures.map((rec, idx) => (
                      <div key={rec.id} className="py-2.5 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
                              #{idx + 1}
                            </span>
                            <span className="truncate text-xs font-bold tabular-nums text-foreground">
                              {rec.armadaNopol}
                            </span>
                            <span className="shrink-0 text-[11px] font-bold text-umb-navy">
                              {rec.trayekKode}
                            </span>
                          </div>
                          <DepartureStatusBadge status={rec.status} />
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span className="truncate">
                            {rec.shelterNama} &middot; {rec.jamAktual}
                          </span>
                          <span className="shrink-0 font-bold tabular-nums text-foreground">
                            {rec.jumlahPenumpang} org
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hidden overflow-x-auto rounded-xl border border-line md:block print:block">
                    <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-line bg-background text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          <th className="px-3.5 py-3">No</th>
                          <th className="px-3.5 py-3">Jam</th>
                          <th className="px-3.5 py-3">Armada</th>
                          <th className="px-3.5 py-3">Rute</th>
                          <th className="px-3.5 py-3">Shelter & Jalur</th>
                          <th className="px-3.5 py-3 text-right">Penumpang</th>
                          <th className="px-3.5 py-3">Status</th>
                          <th className="px-3.5 py-3">Petugas</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {filteredDepartures.map((rec, idx) => (
                          <tr
                            key={rec.id}
                            className={`hover:bg-background/60 ${
                              idx >= visibleCount
                                ? "hidden print:table-row"
                                : ""
                            }`}
                          >
                            <td className="px-3.5 py-3 tabular-nums text-muted-foreground">
                              {idx + 1}
                            </td>
                            <td className="px-3.5 py-3 font-semibold tabular-nums text-foreground">
                              {rec.jamAktual}
                            </td>
                            <td className="px-3.5 py-3 font-bold tabular-nums text-foreground">
                              {rec.armadaNopol}
                            </td>
                            <td className="px-3.5 py-3">
                              <Badge
                                variant="outline"
                                className="border-line bg-surface font-semibold text-umb-navy"
                              >
                                {rec.trayekKode}
                              </Badge>
                            </td>
                            <td className="px-3.5 py-3">
                              <p className="font-medium text-foreground">
                                {rec.shelterNama}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {ZONA_LABELS[rec.zona]}
                              </p>
                            </td>
                            <td className="px-3.5 py-3 text-right font-bold tabular-nums text-foreground">
                              {rec.jumlahPenumpang} org
                            </td>
                            <td className="px-3.5 py-3">
                              <DepartureStatusBadge status={rec.status} />
                            </td>
                            <td className="px-3.5 py-3 text-muted-foreground">
                              {rec.dicatatOleh}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {filteredDepartures.length > visibleCount && (
                      <div className="no-print border-t border-line bg-background/40 px-4 py-3 text-center">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setVisibleCount((prev) => prev + 20)}
                          className="h-9 rounded-full border-line bg-surface px-4 text-xs font-semibold text-umb-navy hover:bg-accent"
                        >
                          Muat {filteredDepartures.length - visibleCount} baris
                          lagi
                        </Button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div>
              <h2 className="mb-3 text-sm font-bold text-foreground">
                2. Ringkasan Temuan Pelanggaran & Sanksi
              </h2>

              {violations.length === 0 ? (
                <p className="rounded-xl border border-line bg-background px-4 py-3 text-xs text-muted-foreground">
                  Nihil pelanggaran operasional tercatat hari ini.
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {violations.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold tabular-nums text-foreground">
                            {v.armadaNopol} ({v.trayekKode})
                          </span>
                          <SanctionStatusBadge status={v.statusSanksi} />
                          {v.kodeSigap && (
                            <span className="text-[11px] font-semibold text-umb-navy">
                              {v.kodeSigap}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-foreground">{v.kategori}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {v.uraian}
                        </p>
                      </div>
                      <div className="text-left text-[11px] text-muted-foreground sm:text-right">
                        <p className="font-semibold tabular-nums text-foreground">
                          {v.waktuCatat}
                        </p>
                        {v.penetapanSanksi && (
                          <p className="font-semibold text-destructive">
                            Skors {v.lamaHariSanksi} hari
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </Reveal>

      <Reveal
        variant="rise"
        delay={90}
        className="no-print hidden md:block"
      >
        <Card className="rounded-2xl border-line bg-surface shadow-none">
          <CardHeader className="flex flex-col gap-2 border-b border-line/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
              <History className="h-4 w-4 text-umb-navy" />
              Arsip Kiriman ke Dishub & UPTAJ
            </CardTitle>
            {(user.role === "staf_terminal" || user.role === "administrator") && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/pemeriksaan" />}
                className="h-9 rounded-full border-line bg-surface px-3.5 text-xs font-semibold text-umb-navy hover:bg-accent"
              >
                <Send className="mr-1.5 h-3.5 w-3.5" />
                Kirim Batch Baru di Pemeriksaan
              </Button>
            )}
          </CardHeader>
            <CardContent className="pt-4">
            <div className="divide-y divide-line">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-umb-navy font-semibold text-white">
                        Terkirim UPTAJ
                      </Badge>
                      <span className="text-xs font-semibold tabular-nums text-foreground">
                        {sub.tanggal} · {sub.waktuKirim}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {sub.catatan} · Dikirim oleh{" "}
                      <span className="font-medium text-foreground">
                        {sub.pengirim}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-muted-foreground">Armada: </span>
                      <strong className="tabular-nums text-foreground">
                        {sub.jumlahArmada}
                      </strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Penumpang: </span>
                      <strong className="tabular-nums text-umb-navy">
                        {sub.totalPenumpang}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}

export default function LaporanPage() {
  const user = usePortalUser();
  if (!user) return null;
  return <LaporanContent user={user} />;
}
