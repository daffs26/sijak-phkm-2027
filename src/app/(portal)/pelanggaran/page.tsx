"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  FileText,
  PencilLine,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import { Reveal } from "@/components/sijak/motion-primitives";
import { MobileSummaryCard } from "@/components/sijak/mobile-summary-card";
import { PortalKpiGrid } from "@/components/sijak/portal-kpi-grid";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import type { RoleKpiCard } from "@/lib/beranda-data";
import { SanctionStatusBadge } from "@/components/sijak/status-badge";
import { StatusAlertBanner } from "@/components/sijak/status-alert-banner";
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
  deleteViolation,
  getMasterData,
  getViolations,
  updateViolation,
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
  const [mobileView, setMobileView] = useState<"daftar" | "catat">("daftar");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(15);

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

  function resetForm() {
    setEditingId(null);
    setArmadaNopol("");
    setTrayekKode("");
    setKategori("");
    setKodeSigap("");
    setUraian("");
    setPenetapanSanksi(false);
    setLamaHariSanksi(2);
  }

  function handleStartEdit(item: PelanggaranRecord) {
    setEditingId(item.id);
    setArmadaNopol(item.armadaNopol);
    setTrayekKode(item.trayekKode);
    setZona(item.zona);
    setKategori(item.kategori);
    setKodeSigap(item.kodeSigap ?? "");
    setUraian(item.uraian);
    setPenetapanSanksi(item.penetapanSanksi);
    setLamaHariSanksi(item.lamaHariSanksi || 2);
    setNotice(null);
    setListNotice(null);
    setMobileView("catat");
  }

  function handleDeleteViolation(item: PelanggaranRecord) {
    const updated = deleteViolation(item.id);
    appendStatusLog(
      user.nama,
      user.jabatan,
      "Batalkan Temuan",
      `Temuan ${item.armadaNopol} (${item.kategori}) dibatalkan oleh ${user.nama}.`
    );
    setRecords(updated);
    setConfirmDeleteId(null);
    if (editingId === item.id) resetForm();
    setListNotice(`Catatan temuan ${item.armadaNopol} dibatalkan.`);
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

    if (editingId) {
      const updated = updateViolation(editingId, {
        armadaNopol,
        trayekKode: trayekKode || "JAK-24",
        zona,
        kategori,
        kodeSigap: kodeSigap.trim() ? kodeSigap.trim().toUpperCase() : undefined,
        uraian: uraian.trim(),
        penetapanSanksi,
        lamaHariSanksi: penetapanSanksi ? lamaHariSanksi : 0,
      });
      appendStatusLog(
        user.nama,
        user.jabatan,
        "Koreksi Temuan",
        `Temuan ${armadaNopol} diperbarui (${kategori}).`
      );
      setRecords(updated);
      setMobileView("daftar");
      setNotice({
        type: "success",
        title: "Catatan temuan diperbarui",
        message: `Perubahan untuk ${armadaNopol} tersimpan.`,
      });
      resetForm();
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
    setMobileView("daftar");
    setNotice({
      type: "success",
      title: penetapanSanksi
        ? `Sanksi larangan narik ${lamaHariSanksi} hari ditetapkan`
        : "Temuan disimpan ke rekap",
      message: `${armadaNopol} tercatat dan langsung masuk ringkasan laporan UPTAJ.`,
    });

    resetForm();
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

  const specialPercent =
    metrics.totalTemuan > 0
      ? Math.round((metrics.jalurKhusus / metrics.totalTemuan) * 100)
      : 0;

  const desktopKpis: RoleKpiCard[] = [
    {
      id: "pelanggaran-total",
      label: "Total Temuan",
      value: String(metrics.totalTemuan),
      delta: "Hari Ini",
      deltaDirection: "up",
      compareLabel: `Khusus ${metrics.jalurKhusus} · Umum ${metrics.jalurUmum}`,
      featured: true,
      icon: "users",
    },
    {
      id: "pelanggaran-rekap",
      label: "Temuan Rekap",
      value: String(metrics.temuanRekap),
      delta: "Pembinaan",
      deltaDirection: "flat",
      compareLabel: "Teguran tanpa skors",
      icon: "bus",
    },
    {
      id: "pelanggaran-aktif",
      label: "Sanksi Aktif",
      value: String(metrics.sanksiAktif),
      delta: metrics.sanksiAktif > 0 ? "Skors" : "Nihil",
      deltaDirection: metrics.sanksiAktif > 0 ? "down" : "flat",
      compareLabel:
        metrics.totalHariSkorsAktif > 0
          ? `${metrics.totalHariSkorsAktif} hari larangan narik`
          : "Tidak ada unit diskors",
      icon: "alert",
    },
    {
      id: "pelanggaran-selesai",
      label: "Sanksi Selesai",
      value: String(metrics.sanksiSelesai),
      delta: "Siap Narik",
      deltaDirection: "up",
      compareLabel: "Kembali beroperasi",
      icon: "clock",
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <Reveal variant="drop">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground sm:text-sm">
            Pantau temuan operasional & status skors armada
          </p>

          <Link
            href="/laporan"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileText className="size-3.5 text-umb-navy" />
            <span>Laporan UPTAJ</span>
          </Link>
        </div>
      </Reveal>

      <MobileSummaryCard
        eyebrow="Temuan Hari Ini"
        metric={String(metrics.totalTemuan)}
        metricSuffix={`Khusus ${metrics.jalurKhusus} · Umum ${metrics.jalurUmum}`}
        gaugeLabel="Jalur Khusus"
        gaugePercent={specialPercent}
        stats={[
          {
            label: "Sanksi Aktif",
            value: String(metrics.sanksiAktif),
            tone: metrics.sanksiAktif > 0 ? "destructive" : "default",
          },
          {
            label: "Pembinaan",
            value: String(metrics.temuanRekap),
            tone: "navy",
          },
          {
            label: "Selesai",
            value: String(metrics.sanksiSelesai),
          },
        ]}
      />

      <PortalKpiGrid
        items={desktopKpis}
        ariaLabel="Ringkasan pelanggaran hari ini"
      />

      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView("daftar")}
          className={`min-h-10 rounded-xl px-3 text-xs font-semibold transition-colors ${
            mobileView === "daftar"
              ? "bg-umb-navy text-white"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Daftar ({records.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileView("catat")}
          className={`min-h-10 rounded-xl px-3 text-xs font-semibold transition-colors ${
            mobileView === "catat"
              ? "bg-umb-navy text-white"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          + Catat Temuan
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Reveal
          variant="rise"
          delay={60}
          className={`min-w-0 lg:col-span-5 ${
            mobileView === "catat" ? "block" : "hidden lg:block"
          }`}
        >
          <Card className="border border-line bg-surface py-5 shadow-2xs ring-0">
            <CardHeader className="border-b border-line/70 px-5 pb-3.5">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                <ShieldAlert className="size-4 text-umb-navy" />
                {editingId ? "Koreksi Catatan Temuan" : "Catat Temuan Baru"}
              </CardTitle>
            </CardHeader>

            <CardContent className="px-5 pt-4">
              {notice && (
                <StatusAlertBanner
                  tone={notice.type}
                  title={notice.title}
                  message={notice.message}
                  className="mb-4"
                />
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Armada
                  </Label>
                  <SijakDropdown
                    value={armadaNopol}
                    onChange={handleSelectArmada}
                    options={armadaOptions}
                    placeholder="Pilih nopol armada"
                    ariaLabel="Pilih nopol armada"
                  />

                  {selectedArmadaMeta && selectedArmadaHistory && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted/70 px-3 py-2 text-[11px]">
                      <span className="font-medium text-foreground">
                        <strong className="text-umb-navy">
                          {selectedArmadaMeta.defaultTrayek}
                        </strong>{" "}
                        &middot; {selectedArmadaMeta.operator}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          selectedArmadaHistory.hasActiveSanction
                            ? "bg-destructive/10 text-destructive"
                            : selectedArmadaHistory.count > 0
                              ? "bg-accent text-umb-navy"
                              : "bg-surface text-muted-foreground"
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
                      Jalur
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
                      Kode SIGAP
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
                  <Label
                    htmlFor="uraian-pelanggaran"
                    className="text-xs font-semibold text-foreground"
                  >
                    Uraian Singkat
                  </Label>
                  <textarea
                    id="uraian-pelanggaran"
                    rows={2}
                    value={uraian}
                    onChange={(e) => {
                      setUraian(e.target.value);
                      if (notice?.type === "error") setNotice(null);
                    }}
                    placeholder="Contoh: Menunggu di luar antrean jalur selama 10 menit"
                    className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-umb-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-umb-cyan/25"
                  />
                </div>

                <div className="space-y-2.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Tindak Lanjut
                  </Label>

                  <div className="grid grid-cols-2 rounded-xl border border-line bg-background p-1">
                    <button
                      type="button"
                      onClick={() => setPenetapanSanksi(false)}
                      className={`flex min-h-10 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors ${
                        !penetapanSanksi
                          ? "bg-umb-navy text-white shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Pembinaan (Non-Skors)
                    </button>

                    <button
                      type="button"
                      onClick={() => setPenetapanSanksi(true)}
                      className={`flex min-h-10 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors ${
                        penetapanSanksi
                          ? "bg-destructive text-white shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Skors (1-7 Hari)
                    </button>
                  </div>

                  {penetapanSanksi && (
                    <div className="space-y-2 rounded-xl border border-line bg-surface-muted/40 p-3">
                      <span className="block text-[11px] font-medium text-muted-foreground">
                        Durasi larangan beroperasi (hari kerja)
                      </span>
                      <div className="grid grid-cols-7 gap-1.5">
                        {DURASI_SANKSI_HARI.map((hari) => (
                          <button
                            key={hari}
                            type="button"
                            onClick={() => setLamaHariSanksi(hari)}
                            className={`min-h-10 rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                              lamaHariSanksi === hari
                                ? "border-umb-navy bg-umb-navy text-white"
                                : "border-line bg-surface text-foreground hover:bg-surface-muted"
                            }`}
                          >
                            {hari}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  {editingId && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetForm}
                      className="h-11 rounded-full border-line px-4 text-xs font-semibold"
                    >
                      Batal
                    </Button>
                  )}
                  <Button
                    type="submit"
                    className="h-11 flex-1 rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                  >
                    {editingId
                      ? "Simpan Perubahan"
                      : penetapanSanksi
                        ? `Tetapkan Sanksi (${lamaHariSanksi} Hari)`
                        : "Simpan Temuan"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </Reveal>

        <div
          className={`min-w-0 lg:col-span-7 ${
            mobileView === "daftar" ? "block" : "hidden lg:block"
          }`}
        >
          <Reveal variant="rise" delay={75}>
            <Card className="border border-line bg-surface py-5 shadow-2xs ring-0">
              <CardHeader className="space-y-3 border-b border-line/70 px-5 pb-4">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle className="text-base font-bold text-foreground">
                    Daftar Temuan & Sanksi
                  </CardTitle>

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

              <CardContent className="px-5 pt-2">
                {listNotice && (
                  <StatusAlertBanner
                    tone="success"
                    message={listNotice}
                    className="mt-3"
                  />
                )}

                {filteredRecords.length === 0 ? (
                  <div className="my-4 rounded-2xl border border-dashed border-line bg-background px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-foreground">
                      Belum ada data pada filter ini
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Ubah kata kunci pencarian atau catat temuan baru.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {filteredRecords.slice(0, visibleCount).map((item) => {
                      const isActiveSanction =
                        item.statusSanksi === "Sanksi Aktif";
                      const isConfirmingDelete = confirmDeleteId === item.id;

                      return (
                        <article
                          key={item.id}
                          className={`py-4 first:pt-3 last:pb-1 ${
                            isActiveSanction
                              ? "-mx-2 rounded-xl bg-destructive/[0.025] px-2"
                              : ""
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold tracking-tight text-foreground tabular-nums">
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
                                <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold text-umb-navy tabular-nums">
                                  {item.kodeSigap}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
                                <Clock className="size-3" />
                                {item.waktuCatat}
                              </span>
                            </div>
                          </div>

                          <h3 className="mt-2 text-sm font-bold text-foreground">
                            {item.kategori}
                          </h3>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:line-clamp-none">
                            {item.uraian}
                          </p>

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
                            <p className="text-[11px] text-muted-foreground">
                              <span className="font-medium text-foreground">
                                {ZONA_LABELS[item.zona]}
                              </span>{" "}
                              &middot;{" "}
                              {item.penetapanSanksi ? (
                                <span
                                  className={`font-semibold ${
                                    isActiveSanction
                                      ? "text-destructive"
                                      : "text-umb-navy"
                                  }`}
                                >
                                  Skors {item.lamaHariSanksi} hari
                                </span>
                              ) : (
                                <span>Pembinaan</span>
                              )}{" "}
                              &middot; {item.dicatatOleh}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {isConfirmingDelete ? (
                                <div className="flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/5 px-2.5 py-1">
                                  <span className="text-[11px] font-medium text-destructive">
                                    Hapus?
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteViolation(item)}
                                    className="rounded-full bg-destructive px-2.5 py-0.5 text-[11px] font-semibold text-white"
                                  >
                                    Ya
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-foreground"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEdit(item)}
                                    aria-label={`Ubah temuan ${item.armadaNopol}`}
                                    className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-[11px] font-semibold text-foreground hover:bg-surface-muted"
                                  >
                                    <PencilLine className="size-3 text-umb-navy" />
                                    Ubah
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(item.id)}
                                    aria-label={`Hapus temuan ${item.armadaNopol}`}
                                    className="inline-flex min-h-9 items-center gap-1 rounded-full border border-destructive/25 bg-surface px-2.5 text-[11px] font-semibold text-destructive hover:bg-destructive/10"
                                  >
                                    <Trash2 className="size-3" />
                                  </button>
                                </>
                              )}

                              {isActiveSanction && !isConfirmingDelete && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCompleteSanction(item)}
                                  className="h-9 shrink-0 rounded-full border-umb-navy/30 bg-surface px-3.5 text-xs font-semibold text-umb-navy hover:bg-accent"
                                >
                                  <CheckCircle2 className="mr-1.5 size-3.5" />
                                  Tandai Selesai
                                </Button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                    {filteredRecords.length > visibleCount && (
                      <div className="pt-2 text-center">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setVisibleCount((prev) => prev + 15)}
                          className="h-10 rounded-full border-line bg-surface px-5 text-xs font-semibold text-umb-navy hover:bg-accent"
                        >
                          Muat {filteredRecords.length - visibleCount} temuan
                          lagi
                        </Button>
                      </div>
                    )}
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
