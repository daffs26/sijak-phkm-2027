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
  const [form, setForm] = useState<KeberangkatanInput>(() => ({
    trayekKode: "",
    armadaNopol: "",
    shelterNama: "",
    zona: "",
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
    form.jumlahPenumpang.trim() !== "" && !Number.isNaN(paxNumber) && paxNumber >= 0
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
      trayekKode: prev.trayekKode || meta?.defaultTrayek || "",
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

    // Kosongkan armada & penumpang agar siap mencatat bus berikutnya
    setForm((prev) => ({
      ...prev,
      armadaNopol: "",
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

  return (
    <div className="space-y-5">
      {/* 3 Kartu Angka Mini (Adaptasi Referensi 2) */}
      <Reveal variant="drop">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0">
            <CardContent className="px-3 sm:px-5">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Tercatat
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-umb-navy tabular-nums sm:text-2xl">
                <AnimatedMetricText value={String(totalTercatat)} />
              </p>
            </CardContent>
          </Card>

          <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0">
            <CardContent className="px-3 sm:px-5">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Penumpang
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
                <AnimatedMetricText value={String(totalPenumpangShift)} />
              </p>
            </CardContent>
          </Card>

          <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0">
            <CardContent className="px-3 sm:px-5">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Perlu Dicek
              </p>
              <p
                className={`mt-0.5 text-xl font-extrabold tabular-nums sm:text-2xl ${
                  totalPerluCek > 0 ? "text-destructive" : "text-foreground"
                }`}
              >
                <AnimatedMetricText value={String(totalPerluCek)} />
              </p>
            </CardContent>
          </Card>
        </div>
      </Reveal>

      {/* Grid Utama: Form (Kiri) + Kartu Pratinjau & Timeline (Kanan) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Kolom Kiri: Form Pencatatan Cepat (Adaptasi Referensi 1) */}
        <Reveal delay={80} className="lg:col-span-7">
          <Card className="gap-4 border border-line bg-surface py-5 shadow-xs ring-0">
            <CardHeader className="flex flex-row items-center justify-between gap-2 px-5">
              <div>
                <CardTitle className="text-base font-bold text-foreground sm:text-lg">
                  Catat Keberangkatan
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Isi data armada yang keluar dari shelter sekarang.
                </p>
              </div>
              <Badge variant="outline" className="border-line text-xs">
                {user.shift ?? "Shift Pagi"}
              </Badge>
            </CardHeader>

            <CardContent className="px-5">
              {banner && (
                <Alert
                  variant={banner.type === "error" ? "destructive" : "default"}
                  className={`mb-5 animate-in fade-in slide-in-from-top-1 duration-200 ${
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
                            className="h-9 bg-umb-navy text-xs font-semibold text-white hover:bg-umb-navy-hover"
                          >
                            Tetap Simpan (Tandai Cek Ulang)
                          </Button>
                        </div>
                      )}
                  </AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
                {/* Baris 1: Trayek & Armada */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="input-trayek"
                      className="text-xs font-semibold text-foreground"
                    >
                      Trayek
                    </Label>
                    <SijakDropdown
                      id="input-trayek"
                      value={form.trayekKode}
                      onChange={(val) => updateField("trayekKode", val)}
                      options={trayekOptions}
                      placeholder="Pilih kode trayek"
                      hasError={Boolean(fieldErrors.trayekKode)}
                    />
                    {fieldErrors.trayekKode && (
                      <p className="text-xs font-medium text-destructive">
                        {fieldErrors.trayekKode}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="input-armada"
                      className="text-xs font-semibold text-foreground"
                    >
                      Armada (Nopol)
                    </Label>
                    <SijakDropdown
                      id="input-armada"
                      value={form.armadaNopol}
                      onChange={handleSelectArmada}
                      options={armadaOptions}
                      placeholder="Pilih nopol armada"
                      hasError={Boolean(fieldErrors.armadaNopol)}
                    />
                    {fieldErrors.armadaNopol && (
                      <p className="text-xs font-medium text-destructive">
                        {fieldErrors.armadaNopol}
                      </p>
                    )}
                  </div>
                </div>

                {/* Baris 2: Shelter & Jam Aktual */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="input-shelter"
                      className="text-xs font-semibold text-foreground"
                    >
                      Shelter Asal
                    </Label>
                    <SijakDropdown
                      id="input-shelter"
                      value={form.shelterNama}
                      onChange={handleSelectShelter}
                      options={shelterOptions}
                      placeholder="Pilih shelter"
                      hasError={Boolean(fieldErrors.shelterNama)}
                    />
                    {fieldErrors.shelterNama && (
                      <p className="text-xs font-medium text-destructive">
                        {fieldErrors.shelterNama}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="input-jam"
                      className="text-xs font-semibold text-foreground"
                    >
                      Jam Aktual Berangkat
                    </Label>
                    <div className="flex gap-2">
                      <SijakTimePicker
                        id="input-jam"
                        value={form.jamAktual}
                        onChange={(val) => updateField("jamAktual", val)}
                        hasError={Boolean(fieldErrors.jamAktual)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          updateField("jamAktual", getCurrentHHmm())
                        }
                        className="h-11 shrink-0 rounded-xl border-line px-3 text-xs font-semibold"
                      >
                        <Clock className="size-3.5" />
                        Sekarang
                      </Button>
                    </div>
                    {fieldErrors.jamAktual && (
                      <p className="text-xs font-medium text-destructive">
                        {fieldErrors.jamAktual}
                      </p>
                    )}
                  </div>
                </div>

                {/* Baris 3: Zona Jalur (Sekali ketuk, ramah satu tangan) */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Zona Jalur Terminal
                  </Label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["jalur_khusus", "jalur_umum"] as ZonaJalur[]).map(
                      (zonaKey) => {
                        const active = form.zona === zonaKey;
                        return (
                          <button
                            key={zonaKey}
                            type="button"
                            onClick={() => updateField("zona", zonaKey)}
                            className={`flex min-h-11 items-center justify-center rounded-xl border px-3 text-xs font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm ${
                              active
                                ? "border-umb-navy bg-accent text-umb-navy shadow-2xs"
                                : fieldErrors.zona
                                  ? "border-destructive bg-surface text-foreground"
                                  : "border-line bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                            }`}
                          >
                            {ZONA_LABELS[zonaKey]}
                          </button>
                        );
                      }
                    )}
                  </div>
                  {fieldErrors.zona && (
                    <p className="text-xs font-medium text-destructive">
                      {fieldErrors.zona}
                    </p>
                  )}
                </div>

                {/* Baris 4: Jumlah Penumpang (How Much? + Stepper) */}
                <div className="space-y-2 rounded-2xl border border-line bg-surface-muted/40 p-3.5 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="input-penumpang"
                      className="text-xs font-semibold text-foreground"
                    >
                      Jumlah Penumpang
                    </Label>
                    <button
                      type="button"
                      onClick={resetPassengers}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcw className="size-3" />
                      Reset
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

                  {/* Pilihan Angka Cepat */}
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {QUICK_PAX_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField("jumlahPenumpang", opt)}
                        className={`min-h-10 rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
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
                    <p className="text-xs font-medium text-destructive">
                      {fieldErrors.jumlahPenumpang}
                    </p>
                  )}
                </div>

                {/* Tombol Simpan Utama */}
                <Button
                  type="submit"
                  className="h-12 w-full rounded-xl bg-umb-navy text-sm font-semibold text-white shadow-sm transition-transform active:scale-[0.99] hover:bg-umb-navy-hover"
                >
                  Catat Keberangkatan
                </Button>
              </form>
            </CardContent>
          </Card>
        </Reveal>

        {/* Kolom Kanan: Kartu Pratinjau Unit + Timeline Shift Ini (Referensi 2 & 3) */}
        <div className="space-y-5 lg:col-span-5">
          {/* Kartu Unit Armada */}
          <Reveal delay={140} variant="pop">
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
                      : form.trayekKode || "Pilih trayek dan nopol"}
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

                {/* 3 Kotak Metrik Mini (Referensi 3) */}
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

                {/* Bar Segmen Beban Kursi */}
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

                {/* Alur Titik Lokasi Shelter -> Zona (Referensi 2) */}
                <div className="rounded-xl border border-line bg-surface-muted/30 p-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex flex-col items-center">
                      <span className="size-2.5 rounded-full bg-umb-navy" />
                      <span className="my-1 h-5 w-px bg-slate-300" />
                      <span className="size-2.5 rounded-full bg-umb-cyan" />
                    </div>
                    <div className="space-y-2 text-xs">
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          Shelter Asal
                        </p>
                        <p className="font-semibold text-foreground">
                          {form.shelterNama || "Belum dipilih"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          Zona Jalur
                        </p>
                        <p className="font-semibold text-foreground">
                          {form.zona ? ZONA_LABELS[form.zona] : "Belum dipilih"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Reveal>

          {/* Timeline Input Shift Berjalan (Referensi 2) */}
          <Reveal delay={200}>
            <Card className="gap-3 border border-line bg-surface py-5 shadow-xs ring-0">
              <CardHeader className="flex flex-row items-center justify-between gap-2 px-5">
                <CardTitle className="text-sm font-bold text-foreground">
                  Catatan Terakhir Shift Ini
                </CardTitle>
                <Link
                  href="/data-harian"
                  className="text-xs font-semibold text-umb-navy hover:underline"
                >
                  Data Harian
                </Link>
              </CardHeader>

              <CardContent className="space-y-3 px-5">
                {records.slice(0, 4).map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-start justify-between gap-3 border-b border-line pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          rec.status === "Cek Ulang"
                            ? "bg-destructive"
                            : "bg-umb-navy"
                        }`}
                      />
                      <div>
                        <p className="text-xs font-bold text-foreground tabular-nums">
                          {rec.jamAktual} &middot; {rec.armadaNopol}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {rec.trayekKode} &middot; {rec.shelterNama} &middot;{" "}
                          {rec.jumlahPenumpang} org
                        </p>
                      </div>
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
