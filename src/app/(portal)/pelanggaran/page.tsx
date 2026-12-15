"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Scale,
  Search,
  ShieldAlert,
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
    hint: "Area kantong shelter dalam terminal",
  },
  {
    value: "jalur_umum",
    label: ZONA_LABELS.jalur_umum,
    hint: "Akses keluar-masuk jalur umum",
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

function PelanggaranContent({ user }: { user: SijakUser }) {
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
    "Semua"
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

  const totalTemuan = records.length;
  const totalSanksiAktif = records.filter(
    (r) => r.statusSanksi === "Sanksi Aktif"
  ).length;
  const totalSanksiSelesai = records.filter(
    (r) => r.statusSanksi === "Sanksi Selesai"
  ).length;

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

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Reveal variant="drop" delay={0}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Pelanggaran & Sanksi Armada
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Catat temuan operasional lapangan dan tetapkan larangan narik 1
              sampai 7 hari bila perlu.
            </p>
          </div>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/laporan" />}
            className="h-11 rounded-full border-line bg-surface px-4 text-sm font-semibold text-foreground hover:bg-surface-muted"
          >
            <FileText className="mr-1.5 h-4 w-4 text-umb-navy" />
            Lihat di Laporan UPTAJ
          </Button>
        </div>
      </Reveal>

      <Reveal variant="rise" delay={30}>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <Card className="rounded-2xl border-umb-navy bg-umb-navy text-white shadow-none">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-white/80">Total Temuan</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums">
                  <AnimatedMetricText value={String(totalTemuan)} />
                </span>
                <span className="text-xs text-white/75">catatan hari ini</span>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-line bg-surface shadow-none">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground">
                Sanksi Aktif
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums text-destructive">
                  <AnimatedMetricText value={String(totalSanksiAktif)} />
                </span>
                <span className="text-xs text-muted-foreground">
                  unit dalam masa larangan narik
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-line bg-surface shadow-none">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground">
                Sanksi Selesai
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums text-umb-navy">
                  <AnimatedMetricText value={String(totalSanksiSelesai)} />
                </span>
                <span className="text-xs text-muted-foreground">
                  siap beroperasi kembali
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </Reveal>

      <div className="grid gap-5 lg:grid-cols-12">
        <Reveal variant="rise" delay={60} className="lg:col-span-5">
          <Card className="rounded-2xl border-line bg-surface shadow-none">
            <CardHeader className="border-b border-line/70 pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                <ShieldAlert className="h-4 w-4 text-umb-navy" />
                Catat Temuan Baru
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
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
                    <AlertCircle className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-umb-navy" />
                  )}
                  <AlertTitle className="font-semibold">
                    {notice.title}
                  </AlertTitle>
                  <AlertDescription>{notice.message}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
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
                  {trayekKode && (
                    <p className="text-xs text-muted-foreground">
                      Trayek terdaftar:{" "}
                      <span className="font-semibold text-umb-navy">
                        {trayekKode}
                      </span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Lokasi Jalur Terminal
                  </Label>
                  <SijakDropdown
                    value={zona}
                    onChange={(val) => setZona(val as ZonaJalur)}
                    options={ZONA_OPTIONS}
                    placeholder="Pilih jalur"
                    ariaLabel="Pilih jalur terminal"
                  />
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
                    htmlFor="kode-sigap"
                    className="text-xs font-semibold text-foreground"
                  >
                    Kode Referensi SIGAP (Opsional)
                  </Label>
                  <Input
                    id="kode-sigap"
                    value={kodeSigap}
                    onChange={(e) => setKodeSigap(e.target.value)}
                    placeholder="Contoh: SGP-2026-042"
                    className="h-11 rounded-xl border-line bg-surface font-medium uppercase"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="uraian-pelanggaran"
                    className="text-xs font-semibold text-foreground"
                  >
                    Uraian Singkat Kejadian
                  </Label>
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
                  <div className="flex items-center gap-1.5">
                    <Scale className="h-4 w-4 text-umb-navy" />
                    <span className="text-xs font-semibold text-foreground">
                      Keputusan Tindak Lanjut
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
                        Durasi larangan beroperasi (hari)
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
                        Armada dilarang menarik penumpang selama{" "}
                        <span className="font-semibold text-foreground">
                          {lamaHariSanksi} hari kerja
                        </span>{" "}
                        sesuai keputusan pengawas terminal.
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

        <Reveal variant="rise" delay={90} className="lg:col-span-7">
          <Card className="rounded-2xl border-line bg-surface shadow-none">
            <CardHeader className="space-y-3 border-b border-line/70 pb-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-base font-semibold text-foreground">
                  Daftar Temuan & Sanksi
                </CardTitle>
                <div className="relative w-full sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nopol, trayek, SIGAP..."
                    className="h-10 rounded-full border-line bg-background pl-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {FILTER_TABS.map((tab) => {
                  const active = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setStatusFilter(tab.value)}
                      className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-umb-navy text-white"
                          : "bg-surface-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent className="space-y-3 pt-4">
              {listNotice && (
                <Alert className="rounded-xl border-umb-navy/20 bg-accent/60 text-umb-navy">
                  <CheckCircle2 className="h-4 w-4 text-umb-navy" />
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
                    Ubah kata kunci pencarian atau catat temuan baru di formulir
                    sebelah kiri.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRecords.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-line bg-background/70 p-4 transition-colors hover:border-umb-navy/25"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold tabular-nums text-foreground">
                            {item.armadaNopol}
                          </span>
                          <Badge
                            variant="outline"
                            className="border-line bg-surface font-semibold text-umb-navy"
                          >
                            {item.trayekKode}
                          </Badge>
                          <SanctionStatusBadge status={item.statusSanksi} />
                        </div>
                        <span className="text-xs font-medium tabular-nums text-muted-foreground">
                          {item.waktuCatat}
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-semibold text-foreground">
                        {item.kategori}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.uraian}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                          <span>{ZONA_LABELS[item.zona]}</span>
                          {item.kodeSigap && (
                            <span className="font-semibold text-umb-navy">
                              SIGAP: {item.kodeSigap}
                            </span>
                          )}
                          {item.penetapanSanksi && (
                            <span className="font-semibold text-destructive">
                              Larangan narik {item.lamaHariSanksi} hari
                            </span>
                          )}
                          <span>Petugas: {item.dicatatOleh}</span>
                        </div>

                        {item.statusSanksi === "Sanksi Aktif" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleCompleteSanction(item)}
                            className="h-9 rounded-full border-umb-navy/30 bg-surface px-3.5 text-xs font-semibold text-umb-navy hover:bg-accent"
                          >
                            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                            Tandai Selesai
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}

export default function PelanggaranPage() {
  const user = usePortalUser();
  if (!user) return null;
  return <PelanggaranContent user={user} />;
}
