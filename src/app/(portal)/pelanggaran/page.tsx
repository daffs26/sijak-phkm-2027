"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  MapPin,
  Scale,
  Search,
  ShieldAlert,
  User,
} from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import { SanctionStatusBadge } from "@/components/sijak/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ZONA_LABELS,
  addViolation,
  appendStatusLog,
  completeViolationSanction,
  getMasterData,
  getViolations,
} from "@/lib/sijak-store";
import type {
  KategoriPelanggaran,
  PelanggaranRecord,
  SijakUser,
  StatusSanksi,
  ZonaJalur,
} from "@/types/sijak";

const KATEGORI_OPTIONS: DropdownOption[] = [
  {
    value: "Menunda keberangkatan (> 5 menit)",
    label: "Menunda keberangkatan (> 5 menit)",
    hint: "Jeda antar-armada melewati batas 5 menit",
  },
  {
    value: "Menyimpang jalur umum atau khusus",
    label: "Menyimpang jalur umum atau khusus",
    hint: "Tidak masuk kantong shelter sesuai rute",
  },
  {
    value: "Berkendara ugal-ugalan",
    label: "Berkendara ugal-ugalan",
    hint: "Membahayakan penumpang atau area terminal",
  },
  {
    value: "Membawa keluarga saat bertugas",
    label: "Membawa keluarga saat bertugas",
    hint: "Melanggar tata tertib operasional pramudi",
  },
  {
    value: "Menolak penumpang prioritas",
    label: "Menolak penumpang prioritas",
    hint: "Lansia, ibu hamil, atau penyandang disabilitas",
  },
  {
    value: "Kelengkapan armada kurang",
    label: "Kelengkapan armada kurang",
    hint: "Atribut Jaklingko, AC, atau alat keselamatan",
  },
];

const ZONA_OPTIONS: DropdownOption[] = [
  {
    value: "jalur_khusus",
    label: ZONA_LABELS.jalur_khusus,
    hint: "Kantong shelter dalam terminal",
  },
  {
    value: "jalur_umum",
    label: ZONA_LABELS.jalur_umum,
    hint: "Akses jalur umum sekitar terminal",
  },
];

const DURASI_SANKSI_HARI = [1, 2, 3, 4, 5, 6, 7] as const;

const FILTER_TABS: Array<{ value: "Semua" | StatusSanksi; label: string }> = [
  { value: "Semua", label: "Semua" },
  { value: "Sanksi Aktif", label: "Sanksi Aktif" },
  { value: "Temuan Rekap", label: "Temuan Rekap" },
  { value: "Sanksi Selesai", label: "Sanksi Selesai" },
];

interface FormNotice {
  type: "success" | "error";
  title: string;
  message: string;
}

function normalizeViolationFilter(
  param: string | null
): "Semua" | StatusSanksi {
  if (
    param === "Sanksi Aktif" ||
    param === "Temuan Rekap" ||
    param === "Sanksi Selesai"
  ) {
    return param;
  }
  return "Semua";
}

function PelanggaranContent({
  user,
  initialFilter,
}: {
  user: SijakUser;
  initialFilter: "Semua" | StatusSanksi;
}) {
  const [master] = useState(() => getMasterData());
  const [records, setRecords] = useState<PelanggaranRecord[]>(() =>
    getViolations()
  );

  const [armadaNopol, setArmadaNopol] = useState("");
  const [trayekKode, setTrayekKode] = useState("");
  const [zona, setZona] = useState<ZonaJalur>("jalur_khusus");
  const [kategori, setKategori] = useState<KategoriPelanggaran | "">("");
  const [kodeSigap, setKodeSigap] = useState("");
  const [uraian, setUraian] = useState("");
  const [penetapanSanksi, setPenetapanSanksi] = useState(false);
  const [lamaHariSanksi, setLamaHariSanksi] = useState<number>(2);
  const [notice, setNotice] = useState<FormNotice | null>(null);
  const [listNotice, setListNotice] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"Semua" | StatusSanksi>(
    initialFilter
  );
  const [searchQuery, setSearchQuery] = useState("");

  const armadaOptions: DropdownOption[] = useMemo(
    () =>
      master.armada.map((a) => ({
        value: a.nopol,
        label: a.nopol,
        hint: `${a.defaultTrayek} · ${a.operator}`,
      })),
    [master.armada]
  );

  const metrics = useMemo(() => {
    let sanksiAktif = 0;
    let temuanRekap = 0;
    let sanksiSelesai = 0;
    let jalurKhusus = 0;
    let jalurUmum = 0;
    let totalHariSkorsAktif = 0;
    const categoryMap = new Map<string, number>();

    for (const rec of records) {
      if (rec.statusSanksi === "Sanksi Aktif") {
        sanksiAktif += 1;
        totalHariSkorsAktif += rec.lamaHariSanksi;
      } else if (rec.statusSanksi === "Temuan Rekap") {
        temuanRekap += 1;
      } else {
        sanksiSelesai += 1;
      }

      if (rec.zona === "jalur_khusus") {
        jalurKhusus += 1;
      } else {
        jalurUmum += 1;
      }

      categoryMap.set(rec.kategori, (categoryMap.get(rec.kategori) ?? 0) + 1);
    }

    const topCategories = Array.from(categoryMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    return {
      totalTemuan: records.length,
      sanksiAktif,
      temuanRekap,
      sanksiSelesai,
      jalurKhusus,
      jalurUmum,
      totalHariSkorsAktif,
      topCategories,
    };
  }, [records]);

  const selectedArmadaMeta = useMemo(
    () => master.armada.find((a) => a.nopol === armadaNopol) ?? null,
    [master.armada, armadaNopol]
  );

  const selectedArmadaHistory = useMemo(() => {
    if (!armadaNopol) return null;
    const matches = records.filter((r) => r.armadaNopol === armadaNopol);
    const hasActiveSanction = matches.some(
      (r) => r.statusSanksi === "Sanksi Aktif"
    );
    return { count: matches.length, hasActiveSanction };
  }, [records, armadaNopol]);

  const tabCounts: Record<"Semua" | StatusSanksi, number> = {
    Semua: metrics.totalTemuan,
    "Sanksi Aktif": metrics.sanksiAktif,
    "Temuan Rekap": metrics.temuanRekap,
    "Sanksi Selesai": metrics.sanksiSelesai,
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== "Semua" && rec.statusSanksi !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.armadaNopol.toLowerCase().includes(q) ||
        rec.trayekKode.toLowerCase().includes(q) ||
        rec.kategori.toLowerCase().includes(q) ||
        rec.uraian.toLowerCase().includes(q) ||
        (rec.kodeSigap?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [records, statusFilter, searchQuery]);

  function handleSelectArmada(nopol: string) {
    setArmadaNopol(nopol);
    const found = master.armada.find((a) => a.nopol === nopol);
    setTrayekKode(found?.defaultTrayek ?? "");
    if (notice?.type === "error") setNotice(null);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!armadaNopol || !kategori || uraian.trim().length < 8) {
      setNotice({
        type: "error",
        title: "Isian belum lengkap",
        message:
          "Pilih nopol armada, jenis pelanggaran, dan tulis uraian kejadian minimal 8 karakter.",
      });
      return;
    }

    const updated = addViolation({
      armadaNopol,
      trayekKode: trayekKode || "JAK-24",
      zona,
      kategori,
      kodeSigap: kodeSigap.trim() ? kodeSigap.trim().toUpperCase() : undefined,
      uraian: uraian.trim(),
      penetapanSanksi,
      lamaHariSanksi: penetapanSanksi ? lamaHariSanksi : 0,
      dicatatOleh: user.nama,
    });

    appendStatusLog(
      user.nama,
      user.jabatan,
      penetapanSanksi ? "Penetapan Sanksi Armada" : "Catat Temuan Lapangan",
      penetapanSanksi
        ? `${armadaNopol} (${trayekKode || "JAK-24"}) dikenai larangan narik ${lamaHariSanksi} hari: ${kategori}.`
        : `${armadaNopol} (${trayekKode || "JAK-24"}) masuk rekap temuan: ${kategori}.`
    );

    setRecords(updated);
    setNotice({
      type: "success",
      title: penetapanSanksi
        ? `Sanksi larangan narik ${lamaHariSanksi} hari ditetapkan`
        : "Temuan disimpan ke rekap",
      message: `${armadaNopol} tercatat dan langsung masuk ringkasan laporan UPTAJ.`,
    });

    setArmadaNopol("");
    setTrayekKode("");
    setKategori("");
    setKodeSigap("");
    setUraian("");
    setPenetapanSanksi(false);
    setLamaHariSanksi(2);
  }

  function handleCompleteSanction(rec: PelanggaranRecord) {
    const updated = completeViolationSanction(rec.id);
    appendStatusLog(
      user.nama,
      user.jabatan,
      "Sanksi Selesai",
      `Masa larangan narik ${rec.armadaNopol} (${rec.lamaHariSanksi} hari) dinyatakan selesai.`
    );
    setRecords(updated);
    setListNotice(
      `Status sanksi ${rec.armadaNopol} diperbarui menjadi Sanksi Selesai.`
    );
  }

  const specialRatio =
    metrics.totalTemuan > 0
      ? Math.round((metrics.jalurKhusus / metrics.totalTemuan) * 100)
      : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      <Reveal variant="drop">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground sm:text-sm">
            <strong className="font-bold text-foreground tabular-nums">
              {metrics.totalTemuan}
            </strong>{" "}
            temuan hari ini &middot;{" "}
            <strong className="font-bold text-destructive tabular-nums">
              {metrics.sanksiAktif}
            </strong>{" "}
            sanksi aktif
          </p>

          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/laporan" />}
            className="h-9 justify-center rounded-full border-line bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            <FileText className="mr-1.5 size-3.5 text-umb-navy" />
            Laporan UPTAJ
          </Button>
        </div>
      </Reveal>

      {/* 4 Kartu KPI Ringkas seirama dengan Beranda */}
      <Reveal variant="rise" delay={30}>
        <section aria-label="Ringkasan pelanggaran hari ini">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Card className="h-full border-umb-navy bg-umb-navy py-4 text-white shadow-2xs ring-0">
              <CardContent className="flex flex-col justify-between gap-2 px-4 sm:px-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white/85">
                      Total Temuan
                    </p>
                    <div className="mt-2 flex flex-wrap items-baseline gap-2">
                      <span className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                        <AnimatedMetricText value={String(metrics.totalTemuan)} />
                      </span>
                      <span className="inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">
                        Hari Ini
                      </span>
                    </div>
                  </div>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-umb-navy">
                    <ShieldAlert className="size-4" />
                  </div>
                </div>
                <p className="text-[11px] font-medium text-white/80">
                  Khusus: {metrics.jalurKhusus} · Umum: {metrics.jalurUmum}
                </p>
              </CardContent>
            </Card>

            <Card className="h-full border border-line bg-surface py-4 text-foreground shadow-2xs ring-0">
              <CardContent className="flex flex-col justify-between gap-2 px-4 sm:px-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-muted-foreground">
                      Sanksi Aktif
                    </p>
                    <div className="mt-2 flex flex-wrap items-baseline gap-2">
                      <span className="text-2xl font-extrabold tracking-tight text-destructive tabular-nums sm:text-3xl">
                        <AnimatedMetricText
                          value={String(metrics.sanksiAktif)}
                          delay={30}
                        />
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          metrics.sanksiAktif > 0
                            ? "bg-destructive/10 text-destructive"
                            : "bg-surface-muted text-muted-foreground"
                        }`}
                      >
                        {metrics.sanksiAktif > 0 ? "Skors Berjalan" : "Nihil"}
                      </span>
                    </div>
                  </div>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <Ban className="size-4" />
                  </div>
                </div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  {metrics.totalHariSkorsAktif > 0
                    ? `${metrics.totalHariSkorsAktif} hari skors berjalan`
                    : "Tidak ada skors"}
                </p>
              </CardContent>
            </Card>

            <Card className="h-full border border-line bg-surface py-4 text-foreground shadow-2xs ring-0">
              <CardContent className="flex flex-col justify-between gap-2 px-4 sm:px-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-muted-foreground">
                      Temuan Rekap
                    </p>
                    <div className="mt-2 flex flex-wrap items-baseline gap-2">
                      <span className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                        <AnimatedMetricText
                          value={String(metrics.temuanRekap)}
                          delay={60}
                        />
                      </span>
                      <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-umb-navy">
                        Pembinaan
                      </span>
                    </div>
                  </div>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-umb-navy">
                    <ClipboardList className="size-4" />
                  </div>
                </div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  Teguran tanpa skors
                </p>
              </CardContent>
            </Card>

            <Card className="h-full border border-line bg-surface py-4 text-foreground shadow-2xs ring-0">
              <CardContent className="flex flex-col justify-between gap-2 px-4 sm:px-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-muted-foreground">
                      Sanksi Selesai
                    </p>
                    <div className="mt-2 flex flex-wrap items-baseline gap-2">
                      <span className="text-2xl font-extrabold tracking-tight text-umb-navy tabular-nums sm:text-3xl">
                        <AnimatedMetricText
                          value={String(metrics.sanksiSelesai)}
                          delay={90}
                        />
                      </span>
                      <span className="inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-bold text-foreground">
                        Siap Narik
                      </span>
                    </div>
                  </div>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-umb-navy text-white">
                    <CheckCircle2 className="size-4" />
                  </div>
                </div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  Beroperasi normal
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      </Reveal>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Kolom Kiri: Form Pencatatan Temuan */}
        <Reveal variant="rise" delay={60} className="lg:col-span-5">
          <Card className="border border-line bg-surface py-5 shadow-2xs ring-0">
            <CardHeader className="border-b border-line/70 px-5 pb-3.5">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                <ShieldAlert className="size-4 text-umb-navy" />
                Catat Temuan Baru
              </CardTitle>
            </CardHeader>

            <CardContent className="px-5 pt-4">
              {notice && (
                <Alert
                  variant={notice.type === "error" ? "destructive" : "default"}
                  className={
                    notice.type === "success"
                      ? "mb-4 rounded-xl border-umb-navy/20 bg-accent/60 text-umb-navy"
                      : "mb-4 rounded-xl"
                  }
                >
                  {notice.type === "error" ? (
                    <AlertCircle className="size-4" />
                  ) : (
                    <CheckCircle2 className="size-4 text-umb-navy" />
                  )}
                  <AlertTitle className="font-semibold">
                    {notice.title}
                  </AlertTitle>
                  <AlertDescription>{notice.message}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Armada Terlapor
                  </Label>
                  <SijakDropdown
                    value={armadaNopol}
                    onChange={handleSelectArmada}
                    options={armadaOptions}
                    placeholder="Pilih nopol armada"
                    ariaLabel="Pilih nopol armada"
                  />

                  {selectedArmadaMeta && selectedArmadaHistory && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-background px-3 py-2 text-[11px]">
                      <span className="font-medium text-foreground">
                        <strong className="text-umb-navy">
                          {selectedArmadaMeta.defaultTrayek}
                        </strong>{" "}
                        · {selectedArmadaMeta.operator}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          selectedArmadaHistory.hasActiveSanction
                            ? "bg-destructive/10 text-destructive"
                            : selectedArmadaHistory.count > 0
                              ? "bg-accent text-umb-navy"
                              : "bg-surface-muted text-muted-foreground"
                        }`}
                      >
                        {selectedArmadaHistory.hasActiveSanction
                          ? "Sedang Sanksi Aktif"
                          : selectedArmadaHistory.count > 0
                            ? `${selectedArmadaHistory.count} temuan hari ini`
                            : "Catatan bersih"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="min-w-0 space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">
                      Lokasi Jalur
                    </Label>
                    <SijakDropdown
                      value={zona}
                      onChange={(val) => setZona(val as ZonaJalur)}
                      options={ZONA_OPTIONS}
                      placeholder="Pilih jalur"
                      ariaLabel="Pilih jalur terminal"
                    />
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <Label
                      htmlFor="kode-sigap"
                      className="text-xs font-semibold text-foreground"
                    >
                      Kode SIGAP (Opsional)
                    </Label>
                    <Input
                      id="kode-sigap"
                      value={kodeSigap}
                      onChange={(e) => setKodeSigap(e.target.value)}
                      placeholder="SGP-2026-042"
                      className="h-11 rounded-xl border-line bg-surface text-sm font-medium uppercase tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Jenis Pelanggaran
                  </Label>
                  <SijakDropdown
                    value={kategori}
                    onChange={(val) => {
                      setKategori(val as KategoriPelanggaran);
                      if (notice?.type === "error") setNotice(null);
                    }}
                    options={KATEGORI_OPTIONS}
                    placeholder="Pilih kategori pelanggaran"
                    ariaLabel="Pilih kategori pelanggaran"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="uraian-pelanggaran"
                      className="text-xs font-semibold text-foreground"
                    >
                      Uraian Singkat Kejadian
                    </Label>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {uraian.trim().length} karakter
                    </span>
                  </div>
                  <textarea
                    id="uraian-pelanggaran"
                    rows={3}
                    value={uraian}
                    onChange={(e) => {
                      setUraian(e.target.value);
                      if (notice?.type === "error") setNotice(null);
                    }}
                    placeholder="Jelaskan lokasi pos, durasi keterlambatan, atau kronologi singkat..."
                    className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-umb-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-umb-cyan/25"
                  />
                </div>

                <div className="space-y-2.5 rounded-2xl border border-line bg-background p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Scale className="size-4 text-umb-navy" />
                      <span className="text-xs font-semibold text-foreground">
                        Keputusan Tindak Lanjut
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {penetapanSanksi ? "Skors Operasi" : "Non-Skors"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPenetapanSanksi(false)}
                      className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        !penetapanSanksi
                          ? "border-umb-navy bg-umb-navy text-white"
                          : "border-line bg-surface text-foreground hover:bg-surface-muted"
                      }`}
                    >
                      Simpan Rekap
                      <span
                        className={`mt-0.5 block text-[11px] font-normal ${
                          !penetapanSanksi
                            ? "text-white/80"
                            : "text-muted-foreground"
                        }`}
                      >
                        Pembinaan tanpa skors
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPenetapanSanksi(true)}
                      className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        penetapanSanksi
                          ? "border-destructive bg-destructive text-white"
                          : "border-line bg-surface text-foreground hover:bg-surface-muted"
                      }`}
                    >
                      Tetapkan Sanksi
                      <span
                        className={`mt-0.5 block text-[11px] font-normal ${
                          penetapanSanksi
                            ? "text-white/85"
                            : "text-muted-foreground"
                        }`}
                      >
                        Larangan narik 1-7 hari
                      </span>
                    </button>
                  </div>

                  {penetapanSanksi && (
                    <div className="space-y-2 pt-1">
                      <span className="block text-xs font-medium text-foreground">
                        Durasi larangan beroperasi (hari kerja)
                      </span>
                      <div className="grid grid-cols-7 gap-1.5">
                        {DURASI_SANKSI_HARI.map((hari) => (
                          <button
                            key={hari}
                            type="button"
                            onClick={() => setLamaHariSanksi(hari)}
                            className={`min-h-11 rounded-xl border text-sm font-bold tabular-nums transition-colors ${
                              lamaHariSanksi === hari
                                ? "border-umb-navy bg-umb-navy text-white"
                                : "border-line bg-surface text-foreground hover:bg-surface-muted"
                            }`}
                          >
                            {hari}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Unit ditandai{" "}
                        <strong className="text-destructive">
                          Sanksi Aktif
                        </strong>{" "}
                        dan dilarang berangkat selama{" "}
                        <strong className="text-foreground">
                          {lamaHariSanksi} hari kerja
                        </strong>
                        .
                      </p>
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                >
                  {penetapanSanksi
                    ? `Simpan & Tetapkan Sanksi (${lamaHariSanksi} Hari)`
                    : "Simpan sebagai Temuan Rekap"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Reveal>

        {/* Kolom Kanan: Analisis Singkat + Daftar Terstruktur */}
        <div className="space-y-4 lg:col-span-7">
          {metrics.totalTemuan > 0 && (
            <Reveal variant="rise" delay={75}>
              <Card className="border border-line bg-surface py-4 shadow-xs ring-0">
                <CardContent className="grid gap-4 px-5 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">
                        Sebaran Jalur Pelanggaran
                      </span>
                      <span className="font-semibold tabular-nums text-umb-navy">
                        {specialRatio}% Jalur Khusus
                      </span>
                    </div>
                    <div className="mt-2.5 flex h-2.5 overflow-hidden rounded-full bg-surface-muted">
                      <div
                        style={{ width: `${specialRatio}%` }}
                        className="bg-umb-navy transition-[width] duration-300"
                      />
                      <div
                        style={{ width: `${100 - specialRatio}%` }}
                        className="bg-umb-cyan transition-[width] duration-300"
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-umb-navy" />
                        Jalur Khusus:{" "}
                        <strong className="tabular-nums text-foreground">
                          {metrics.jalurKhusus}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-umb-cyan" />
                        Jalur Umum:{" "}
                        <strong className="tabular-nums text-foreground">
                          {metrics.jalurUmum}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-line pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                    <p className="text-xs font-semibold text-foreground">
                      Pelanggaran Terbanyak
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {metrics.topCategories.map((cat) => (
                        <div
                          key={cat.name}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="truncate text-muted-foreground">
                            {cat.name}
                          </span>
                          <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 font-bold tabular-nums text-foreground">
                            {cat.count}x
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          )}

          <Reveal variant="rise" delay={90}>
            <Card className="border border-line bg-surface py-5 shadow-xs ring-0">
              <CardHeader className="space-y-3 border-b border-line/70 px-5 pb-4">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base font-bold text-foreground">
                      Daftar Temuan & Sanksi
                    </CardTitle>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Menampilkan {filteredRecords.length} dari{" "}
                      {records.length} catatan operasional.
                    </p>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nopol, rute, SIGAP..."
                      aria-label="Cari temuan pelanggaran"
                      className="h-9 rounded-full border-line bg-surface-muted/60 pl-8 text-xs focus-visible:bg-surface"
                    />
                  </div>
                </div>

                <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                  {FILTER_TABS.map((tab) => {
                    const active = statusFilter === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => setStatusFilter(tab.value)}
                        className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-umb-navy text-white"
                            : "bg-surface-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-surface text-foreground"
                          }`}
                        >
                          {tabCounts[tab.value]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </CardHeader>

              <CardContent className="space-y-3 px-5 pt-4">
                {listNotice && (
                  <Alert className="rounded-xl border-umb-navy/20 bg-accent/60 text-umb-navy">
                    <CheckCircle2 className="size-4 text-umb-navy" />
                    <AlertDescription className="font-medium">
                      {listNotice}
                    </AlertDescription>
                  </Alert>
                )}

                {filteredRecords.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-line bg-background px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-foreground">
                      Belum ada data pada filter ini
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Ubah kata kunci pencarian atau catat temuan baru di
                      formulir sebelah kiri.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredRecords.map((item) => {
                      const isActiveSanction =
                        item.statusSanksi === "Sanksi Aktif";

                      return (
                        <article
                          key={item.id}
                          className={`rounded-2xl border bg-surface p-4 transition-colors ${
                            isActiveSanction
                              ? "border-destructive/30"
                              : "border-line hover:border-umb-navy/30"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold tracking-tight tabular-nums text-foreground">
                                {item.armadaNopol}
                              </span>
                              <Badge
                                variant="outline"
                                className="border-line bg-background font-semibold text-umb-navy"
                              >
                                {item.trayekKode}
                              </Badge>
                              <SanctionStatusBadge status={item.statusSanksi} />
                            </div>

                            <div className="flex items-center gap-2">
                              {item.kodeSigap && (
                                <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold tabular-nums text-umb-navy">
                                  {item.kodeSigap}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-xs font-medium tabular-nums text-muted-foreground">
                                <Clock className="size-3" />
                                {item.waktuCatat}
                              </span>
                            </div>
                          </div>

                          <h3 className="mt-2.5 text-sm font-bold text-foreground">
                            {item.kategori}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {item.uraian}
                          </p>

                          <div className="mt-3.5 flex flex-col gap-3 rounded-xl border border-line/80 bg-background px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <MapPin className="size-3.5 text-umb-navy" />
                                <span className="font-medium text-foreground">
                                  {ZONA_LABELS[item.zona]}
                                </span>
                              </span>

                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <Scale className="size-3.5 text-umb-navy" />
                                {item.penetapanSanksi ? (
                                  <span
                                    className={`font-bold ${
                                      isActiveSanction
                                        ? "text-destructive"
                                        : "text-umb-navy"
                                    }`}
                                  >
                                    Larangan narik {item.lamaHariSanksi} hari
                                  </span>
                                ) : (
                                  <span className="font-medium text-foreground">
                                    Pembinaan / Non-skors
                                  </span>
                                )}
                              </span>

                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <User className="size-3.5 text-umb-navy" />
                                <span>{item.dicatatOleh}</span>
                              </span>
                            </div>

                            {isActiveSanction && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleCompleteSanction(item)}
                                className="h-10 w-full shrink-0 rounded-full border-umb-navy/30 bg-surface px-3.5 text-xs font-semibold text-umb-navy hover:bg-accent sm:h-9 sm:w-auto"
                              >
                                <CheckCircle2 className="mr-1.5 size-3.5" />
                                Tandai Selesai
                              </Button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </div>
    </div>
  );
}

function PelanggaranWithParams({ user }: { user: SijakUser }) {
  const searchParams = useSearchParams();
  const initialFilter = normalizeViolationFilter(searchParams.get("status"));
  return (
    <PelanggaranContent
      key={initialFilter}
      user={user}
      initialFilter={initialFilter}
    />
  );
}

export default function PelanggaranPage() {
  const user = usePortalUser();
  if (!user) return null;
  return (
    <Suspense fallback={null}>
      <PelanggaranWithParams user={user} />
    </Suspense>
  );
}
