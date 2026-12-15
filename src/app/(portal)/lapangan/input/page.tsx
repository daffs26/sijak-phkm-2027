"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import { JaklingkoIllustration } from "@/components/sijak/jaklingko-illustration";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import { SijakTimePicker } from "@/components/sijak/sijak-time-picker";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ZONA_LABELS,
  computeJedaMenit,
  getDepartures,
  getMasterData,
  saveKeberangkatan,
} from "@/lib/sijak-store";
import type {
  KeberangkatanInput,
  KeberangkatanRecord,
  KeberangkatanValidation,
  SijakUser,
  ZonaJalur,
} from "@/types/sijak";

function getCurrentHHmm(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

const QUICK_PAX_OPTIONS = ["3", "5", "7", "9"] as const;

interface FeedbackBanner {
  type: "success" | "error" | "warning";
  title: string;
  message: string;
}

function InputKeberangkatanContent({ user }: { user: SijakUser }) {
  const [master] = useState(() => getMasterData());
  const [records, setRecords] = useState<KeberangkatanRecord[]>(() =>
    getDepartures()
  );
  // Pre-fill shelter & zona bawaan agar petugas lapangan cukup memilih armada & kirim
  const [form, setForm] = useState<KeberangkatanInput>(() => ({
    trayekKode: "",
    armadaNopol: "",
    shelterNama: master.shelter[0]?.nama ?? "Shelter Timur 1",
    zona: master.shelter[0]?.defaultZona ?? "jalur_khusus",
    jamAktual: getCurrentHHmm(),
    jumlahPenumpang: "7",
  }));
  const [validation, setValidation] = useState<KeberangkatanValidation | null>(
    null
  );
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);

  const trayekOptions: DropdownOption[] = useMemo(
    () =>
      master.trayek.map((t) => ({
        value: t.kode,
        label: t.kode,
        hint: t.rute,
      })),
    [master.trayek]
  );

  const armadaOptions: DropdownOption[] = useMemo(
    () =>
      master.armada.map((a) => ({
        value: a.nopol,
        label: a.nopol,
        hint: `${a.defaultTrayek} · ${a.operator}`,
      })),
    [master.armada]
  );

  const shelterOptions: DropdownOption[] = useMemo(
    () =>
      master.shelter.map((s) => ({
        value: s.nama,
        label: s.nama,
        hint: ZONA_LABELS[s.defaultZona],
      })),
    [master.shelter]
  );

  const totalTercatat = records.length;
  const totalPenumpangShift = records.reduce(
    (sum, r) => sum + r.jumlahPenumpang,
    0
  );
  const totalPerluCek = records.filter((r) => r.status === "Cek Ulang").length;

  const selectedArmada = master.armada.find(
    (a) => a.nopol === form.armadaNopol
  );
  const kapasitas = selectedArmada?.kapasitasKursi ?? 9;
  const paxNumber = Number(form.jumlahPenumpang);
  const safePax =
    form.jumlahPenumpang.trim() !== "" &&
    !Number.isNaN(paxNumber) &&
    paxNumber >= 0
      ? paxNumber
      : 0;
  const loadPercent = Math.round((safePax / kapasitas) * 100);
  const previewJeda = computeJedaMenit(
    form.trayekKode,
    form.jamAktual,
    records
  );

  function updateField<K extends keyof KeberangkatanInput>(
    key: K,
    value: KeberangkatanInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (validation) {
      setValidation(null);
    }
    if (banner?.type !== "success") {
      setBanner(null);
    }
  }

  function handleSelectArmada(nopol: string) {
    const meta = master.armada.find((a) => a.nopol === nopol);
    setForm((prev) => ({
      ...prev,
      armadaNopol: nopol,
      trayekKode: meta?.defaultTrayek || prev.trayekKode,
    }));
    setValidation(null);
    setBanner(null);
  }

  function handleSelectShelter(nama: string) {
    const meta = master.shelter.find((s) => s.nama === nama);
    setForm((prev) => ({
      ...prev,
      shelterNama: nama,
      zona: meta?.defaultZona ?? prev.zona,
    }));
    setValidation(null);
    setBanner(null);
  }

  function stepPassengers(delta: number) {
    const next = Math.max(0, Math.min(40, safePax + delta));
    updateField("jumlahPenumpang", String(next));
  }

  function resetPassengers() {
    updateField("jumlahPenumpang", "0");
  }

  function submitRecord(allowSelisihFlag: boolean) {
    const res = saveKeberangkatan(
      form,
      user.nama,
      user.shift ?? "Shift Pagi",
      allowSelisihFlag
    );

    if (!res.ok) {
      setValidation(res.validation);
      setBanner({
        type: res.validation.hasHardBlock ? "error" : "warning",
        title: res.validation.hasHardBlock
          ? "Periksa kolom yang ditandai"
          : "Angka penumpang terlihat selisih",
        message:
          res.validation.summaryMessage ??
          "Cek lagi isian Anda sebelum menyimpan.",
      });
      return;
    }

    setRecords(res.records);
    setValidation(null);
    setBanner({
      type: "success",
      title: `Tersimpan (${res.record?.status ?? "Dicatat"})`,
      message: `${res.record?.armadaNopol} (${res.record?.trayekKode}) tercatat pukul ${res.record?.waktuServer}.`,
    });

    // Reset armada & penumpang; shelter & zona tetap tersimpan untuk unit berikutnya
    setForm((prev) => ({
      ...prev,
      armadaNopol: "",
      trayekKode: "",
      jamAktual: getCurrentHHmm(),
      jumlahPenumpang: "7",
    }));
  }

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submitRecord(false);
  }

  const fieldErrors = validation?.fieldErrors ?? {};
  const totalSegments = 16;
  const filledSegments = Math.min(
    totalSegments,
    Math.round((Math.min(loadPercent, 135) / 135) * totalSegments)
  );
  const isOverCap = safePax > 9;
  const isZeroPax = safePax === 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Strip Ringkas Mobile (menghemat ruang tanpa mengurangi informasi) */}
      <Reveal variant="drop" className="sm:hidden">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-xs shadow-2xs">
          <div className="flex items-center gap-3">
            <span>
              <strong className="font-extrabold text-umb-navy tabular-nums">
                {totalTercatat}
              </strong>{" "}
              <span className="text-muted-foreground">unit</span>
            </span>
            <span className="text-line">|</span>
            <span>
              <strong className="font-extrabold text-foreground tabular-nums">
                {totalPenumpangShift}
              </strong>{" "}
              <span className="text-muted-foreground">penumpang</span>
            </span>
          </div>

          <Link
            href="/data-harian?filter=cek-ulang"
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
              totalPerluCek > 0
                ? "bg-destructive/10 text-destructive"
                : "bg-surface-muted text-muted-foreground"
            }`}
          >
            {totalPerluCek} cek ulang
          </Link>
        </div>
      </Reveal>

      {/* 3 Kartu Angka Desktop/Tablet */}
      <Reveal variant="drop" className="hidden sm:block">
        <div className="grid grid-cols-3 gap-4">
          <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0">
            <CardContent className="px-5">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Tercatat
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-umb-navy tabular-nums">
                <AnimatedMetricText value={String(totalTercatat)} />
              </p>
            </CardContent>
          </Card>

          <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0">
            <CardContent className="px-5">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Penumpang
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-foreground tabular-nums">
                <AnimatedMetricText value={String(totalPenumpangShift)} />
              </p>
            </CardContent>
          </Card>

          <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0">
            <CardContent className="px-5">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Perlu Dicek
              </p>
              <p
                className={`mt-0.5 text-2xl font-extrabold tabular-nums ${
                  totalPerluCek > 0 ? "text-destructive" : "text-foreground"
                }`}
              >
                <AnimatedMetricText value={String(totalPerluCek)} />
              </p>
            </CardContent>
          </Card>
        </div>
      </Reveal>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        {/* Form Pencatatan Minimalis: Armada dulu -> Trayek otomatis */}
        <Reveal delay={40} className="lg:col-span-7">
          <Card className="gap-3 border border-line bg-surface py-4 shadow-xs ring-0 sm:gap-4 sm:py-5">
            <CardHeader className="hidden flex-row items-center justify-between gap-2 px-5 sm:flex">
              <div>
                <CardTitle className="text-lg font-bold text-foreground">
                  Catat Keberangkatan
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Pilih armada, pastikan jumlah penumpang, lalu simpan.
                </p>
              </div>
              <Badge variant="outline" className="border-line text-xs">
                {user.shift ?? "Shift Pagi"}
              </Badge>
            </CardHeader>

            <CardContent className="px-4 sm:px-5">
              {banner && (
                <Alert
                  variant={banner.type === "error" ? "destructive" : "default"}
                  className={`mb-4 animate-in fade-in slide-in-from-top-1 duration-150 ${
                    banner.type === "success"
                      ? "border-umb-cyan/40 bg-accent/60 text-foreground"
                      : banner.type === "warning"
                        ? "border-amber-300 bg-amber-50 text-foreground"
                        : "border-destructive/30 bg-destructive/5"
                  }`}
                >
                  {banner.type === "success" ? (
                    <CheckCircle2 className="size-4 text-umb-navy" />
                  ) : (
                    <AlertCircle className="size-4" />
                  )}
                  <AlertTitle className="font-semibold">
                    {banner.title}
                  </AlertTitle>
                  <AlertDescription className="space-y-2">
                    <p>{banner.message}</p>
                    {banner.type === "success" && (
                      <Link
                        href="/data-harian"
                        className="inline-flex items-center gap-1 text-xs font-bold text-umb-navy hover:underline"
                      >
                        <span>Lihat di Data Harian</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    )}
                    {banner.type === "warning" &&
                      validation?.hasSelisihWarning &&
                      !validation.hasHardBlock && (
                        <div className="pt-1">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => submitRecord(true)}
                            className="h-9 rounded-full bg-umb-navy px-4 text-xs font-semibold text-white hover:bg-umb-navy-hover"
                          >
                            Tetap Simpan (Tandai Cek Ulang)
                          </Button>
                        </div>
                      )}
                  </AlertDescription>
                </Alert>
              )}

              <form
                onSubmit={handleFormSubmit}
                className="space-y-3.5 sm:space-y-4"
                noValidate
              >
                {/* Baris 1: Armada + Trayek (sejajar agar hemat ruang & minim scroll) */}
                <div className="grid grid-cols-12 gap-2.5 sm:gap-3.5">
                  <div className="col-span-7 min-w-0 space-y-1.5">
                    <Label
                      htmlFor="input-armada"
                      className="text-xs font-semibold text-foreground"
                    >
                      Armada (Nopol)
                    </Label>
                    <SijakDropdown
                      id="input-armada"
                      ariaLabel="Pilih Armada (Nopol)"
                      value={form.armadaNopol}
                      onChange={handleSelectArmada}
                      options={armadaOptions}
                      placeholder="Pilih armada"
                      hasError={Boolean(fieldErrors.armadaNopol)}
                    />
                    {fieldErrors.armadaNopol && (
                      <p className="text-[11px] font-medium text-destructive">
                        {fieldErrors.armadaNopol}
                      </p>
                    )}
                  </div>

                  <div className="col-span-5 min-w-0 space-y-1.5">
                    <Label
                      htmlFor="input-trayek"
                      className="text-xs font-semibold text-foreground"
                    >
                      Rute
                    </Label>
                    <SijakDropdown
                      id="input-trayek"
                      ariaLabel="Pilih Rute"
                      align="right"
                      value={form.trayekKode}
                      onChange={(val) => updateField("trayekKode", val)}
                      options={trayekOptions}
                      placeholder="Pilih rute"
                      hasError={Boolean(fieldErrors.trayekKode)}
                    />
                    {fieldErrors.trayekKode && (
                      <p className="text-[11px] font-medium text-destructive">
                        {fieldErrors.trayekKode}
                      </p>
                    )}
                  </div>
                </div>

                {/* Baris 2: Shelter + Jam Aktual */}
                <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-12 sm:gap-3.5">
                  <div className="min-w-0 min-[380px]:col-span-6 space-y-1.5">
                    <Label
                      htmlFor="input-shelter"
                      className="text-xs font-semibold text-foreground"
                    >
                      Shelter Pos
                    </Label>
                    <SijakDropdown
                      id="input-shelter"
                      ariaLabel="Pilih Shelter Pos"
                      value={form.shelterNama}
                      onChange={handleSelectShelter}
                      options={shelterOptions}
                      placeholder="Pilih shelter"
                      hasError={Boolean(fieldErrors.shelterNama)}
                    />
                    {fieldErrors.shelterNama && (
                      <p className="text-[11px] font-medium text-destructive">
                        {fieldErrors.shelterNama}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 min-[380px]:col-span-6 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label
                        htmlFor="input-jam"
                        className="text-xs font-semibold text-foreground"
                      >
                        Jam Berangkat
                      </Label>
                      <button
                        type="button"
                        onClick={() => updateField("jamAktual", getCurrentHHmm())}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-umb-navy hover:underline"
                      >
                        <Clock className="size-3" />
                        Sekarang
                      </button>
                    </div>
                    <SijakTimePicker
                      id="input-jam"
                      value={form.jamAktual}
                      onChange={(val) => updateField("jamAktual", val)}
                      hasError={Boolean(fieldErrors.jamAktual)}
                    />
                    {fieldErrors.jamAktual && (
                      <p className="text-[11px] font-medium text-destructive">
                        {fieldErrors.jamAktual}
                      </p>
                    )}
                  </div>
                </div>

                {/* Baris 3: Zona Jalur (Segmented Pill Ringkas) */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 rounded-xl border border-line bg-background p-1">
                    {(["jalur_khusus", "jalur_umum"] as ZonaJalur[]).map(
                      (zonaKey) => {
                        const active = form.zona === zonaKey;
                        return (
                          <button
                            key={zonaKey}
                            type="button"
                            onClick={() => updateField("zona", zonaKey)}
                            className={`flex min-h-10 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              active
                                ? "bg-umb-navy text-white shadow-2xs"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {ZONA_LABELS[zonaKey]}
                          </button>
                        );
                      }
                    )}
                  </div>
                  {fieldErrors.zona && (
                    <p className="text-[11px] font-medium text-destructive">
                      {fieldErrors.zona}
                    </p>
                  )}
                </div>

                {/* Baris 4: Jumlah Penumpang + Indikator Batas Wajar Terpadu */}
                <div className="space-y-2.5 rounded-2xl border border-line bg-background/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor="input-penumpang"
                        className="text-xs font-semibold text-foreground"
                      >
                        Penumpang
                      </Label>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          isOverCap || isZeroPax
                            ? "bg-destructive/10 text-destructive"
                            : "bg-accent text-umb-navy"
                        }`}
                      >
                        {isOverCap
                          ? `Melebihi ${kapasitas} kursi`
                          : isZeroPax
                            ? "Kosong (0)"
                            : `Wajar (${safePax}/${kapasitas})`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={resetPassengers}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcw className="size-3" />
                      0
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepPassengers(-1)}
                      aria-label="Kurangi 1 penumpang"
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-foreground shadow-2xs transition-colors hover:bg-surface-muted active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Minus className="size-4" />
                    </button>

                    <Input
                      id="input-penumpang"
                      type="number"
                      min={0}
                      max={40}
                      inputMode="numeric"
                      value={form.jumlahPenumpang}
                      onChange={(e) =>
                        updateField("jumlahPenumpang", e.target.value)
                      }
                      aria-invalid={Boolean(fieldErrors.jumlahPenumpang)}
                      className="h-11 rounded-xl border-line bg-surface text-center text-lg font-extrabold text-foreground tabular-nums"
                    />

                    <button
                      type="button"
                      onClick={() => stepPassengers(1)}
                      aria-label="Tambah 1 penumpang"
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-foreground shadow-2xs transition-colors hover:bg-surface-muted active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {QUICK_PAX_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField("jumlahPenumpang", opt)}
                        className={`min-h-10 rounded-full border text-xs font-semibold tabular-nums transition-colors ${
                          form.jumlahPenumpang === opt
                            ? "border-umb-navy bg-umb-navy text-white"
                            : "border-line bg-surface text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        {opt} org
                      </button>
                    ))}
                  </div>

                  {fieldErrors.jumlahPenumpang && (
                    <p className="text-[11px] font-medium text-destructive">
                      {fieldErrors.jumlahPenumpang}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="h-12 w-full rounded-full bg-umb-navy text-sm font-semibold text-white shadow-sm transition-transform active:scale-[0.99] hover:bg-umb-navy-hover"
                >
                  Simpan Keberangkatan
                </Button>
              </form>
            </CardContent>
          </Card>
        </Reveal>

        {/* Kolom Kanan: Pratinjau Visual khusus Desktop + Riwayat Singkat */}
        <div className="space-y-4 lg:col-span-5">
          <Reveal delay={80} variant="pop" className="hidden lg:block">
            <Card className="gap-4 border border-line bg-surface py-5 shadow-xs ring-0">
              <CardHeader className="flex flex-row items-start justify-between gap-2 px-5">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">
                    Pratinjau Armada
                  </p>
                  <CardTitle className="mt-0.5 text-lg font-extrabold tracking-tight text-foreground tabular-nums">
                    {form.armadaNopol || "Belum pilih armada"}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {selectedArmada
                      ? `${selectedArmada.operator} · ${form.trayekKode || selectedArmada.defaultTrayek}`
                      : form.trayekKode || "Pilih nopol armada"}
                  </p>
                </div>

                <Badge
                  className={
                    isOverCap
                      ? "bg-destructive/10 font-semibold text-destructive"
                      : "bg-accent font-semibold text-umb-navy"
                  }
                >
                  {isOverCap ? "Cek Selisih" : "Siap Catat"}
                </Badge>
              </CardHeader>

              <CardContent className="space-y-4 px-5">
                <div className="flex items-center justify-center rounded-2xl bg-surface py-1">
                  <JaklingkoIllustration />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-line bg-surface-muted/40 p-2.5 text-center">
                    <p className="text-[11px] text-muted-foreground">Kabin</p>
                    <p className="mt-0.5 text-sm font-extrabold text-foreground tabular-nums">
                      {loadPercent}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-muted/40 p-2.5 text-center">
                    <p className="text-[11px] text-muted-foreground">
                      Penumpang
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-foreground tabular-nums">
                      {safePax} org
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-muted/40 p-2.5 text-center">
                    <p className="text-[11px] text-muted-foreground">
                      Jeda Bus
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-umb-navy tabular-nums">
                      {previewJeda !== null ? `${previewJeda} mnt` : "-"}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Beban Kursi (batas wajar 7-9 org)</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {safePax}/{kapasitas}
                    </span>
                  </div>
                  <div className="grid grid-cols-16 gap-1">
                    {Array.from({ length: totalSegments }).map((_, idx) => {
                      const active = idx < filledSegments;
                      return (
                        <span
                          key={idx}
                          className={`h-3 rounded-xs transition-colors duration-200 ${
                            !active
                              ? "bg-slate-200"
                              : isOverCap && idx >= 12
                                ? "bg-destructive"
                                : idx >= 9
                                  ? "bg-umb-cyan"
                                  : "bg-umb-navy"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={100}>
            <Card className="gap-3 border border-line bg-surface py-4 shadow-xs ring-0 sm:py-5">
              <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 sm:px-5">
                <CardTitle className="text-sm font-bold text-foreground">
                  Catatan Terakhir
                </CardTitle>
                <Link
                  href="/data-harian"
                  className="text-xs font-semibold text-umb-navy hover:underline"
                >
                  Lihat Semua
                </Link>
              </CardHeader>

              <CardContent className="space-y-2.5 px-4 sm:px-5">
                {records.slice(0, 3).map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground tabular-nums">
                        {rec.jamAktual} &middot; {rec.armadaNopol}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {rec.trayekKode} &middot; {rec.shelterNama} &middot;{" "}
                        {rec.jumlahPenumpang} org
                      </p>
                    </div>

                    <Badge
                      variant={
                        rec.status === "Cek Ulang" ? "destructive" : "secondary"
                      }
                      className="shrink-0 text-[10px] font-semibold"
                    >
                      {rec.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </div>
    </div>
  );
}

export default function InputKeberangkatanPage() {
  const user = usePortalUser();
  if (!user) return null;
  return <InputKeberangkatanContent user={user} />;
}
