"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  PencilLine,
  Plus,
  Search,
  X,
} from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import { Reveal } from "@/components/sijak/motion-primitives";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import { SijakTimePicker } from "@/components/sijak/sijak-time-picker";
import { DepartureStatusBadge } from "@/components/sijak/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABELS } from "@/lib/session";
import {
  STANDARD_JAKLINGKO_CAPACITY,
  ZONA_LABELS,
  getDepartures,
  getMasterData,
  handoverShiftByDanru,
  repairKeberangkatan,
} from "@/lib/sijak-store";
import type { KeberangkatanRecord, SijakUser } from "@/types/sijak";

type StatusFilter = "semua" | "cek-ulang" | "dicatat" | "siap" | "selesai";

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "cek-ulang", label: "Cek Ulang" },
  { key: "dicatat", label: "Dicatat" },
  { key: "siap", label: "Siap Diperiksa" },
  { key: "selesai", label: "Diperiksa / Terkirim" },
];

function normalizeStatusFilter(param: string | null): StatusFilter {
  if (
    param === "cek-ulang" ||
    param === "dicatat" ||
    param === "siap" ||
    param === "selesai"
  ) {
    return param;
  }
  return "semua";
}

function DataHarianContent({
  user,
  initialFilter,
}: {
  user: SijakUser;
  initialFilter: StatusFilter;
}) {
  const [records, setRecords] = useState<KeberangkatanRecord[]>(() =>
    getDepartures()
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialFilter);
  const [trayekFilter, setTrayekFilter] = useState<string>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [handoverNote, setHandoverNote] = useState("");
  const [notice, setNotice] = useState<{
    type: "success" | "info";
    title: string;
    message: string;
  } | null>(null);

  const [editing, setEditing] = useState<KeberangkatanRecord | null>(null);
  const [editPax, setEditPax] = useState("");
  const [editJam, setEditJam] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const master = useMemo(() => getMasterData(), []);

  useEffect(() => {
    if (!editing) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setEditing(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [editing]);

  const trayekOptions: DropdownOption[] = useMemo(
    () => [
      { value: "semua", label: "Semua Rute" },
      ...master.trayek.map((t) => ({ value: t.kode, label: t.kode, hint: t.rute })),
    ],
    [master.trayek]
  );

  const countCekUlang = records.filter((r) => r.status === "Cek Ulang").length;
  const countDicatat = records.filter((r) => r.status === "Dicatat").length;
  const countSiap = records.filter((r) => r.status === "Siap Diperiksa").length;

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter === "cek-ulang" && rec.status !== "Cek Ulang") {
        return false;
      }
      if (statusFilter === "dicatat" && rec.status !== "Dicatat") return false;
      if (statusFilter === "siap" && rec.status !== "Siap Diperiksa") {
        return false;
      }
      if (
        statusFilter === "selesai" &&
        rec.status !== "Diperiksa" &&
        rec.status !== "Terkirim"
      ) {
        return false;
      }
      if (trayekFilter !== "semua" && rec.trayekKode !== trayekFilter) {
        return false;
      }
      if (q) {
        const hay = `${rec.armadaNopol} ${rec.trayekKode} ${rec.shelterNama} ${rec.dicatatOleh}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, statusFilter, trayekFilter, searchQuery]);

  const canHandover = user.role === "danru" || user.role === "administrator";

  function openEditModal(record: KeberangkatanRecord) {
    setEditing(record);
    setEditPax(String(record.jumlahPenumpang));
    setEditJam(record.jamAktual);
    setEditError(null);
  }

  function handleSaveRepair(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;

    const paxNum = Number(editPax.trim());
    const res = repairKeberangkatan(
      editing.id,
      paxNum,
      editJam,
      user.nama,
      ROLE_LABELS[user.role]
    );
    if (!res.ok) {
      setEditError(res.message ?? "Periksa kembali angka yang dimasukkan.");
      return;
    }

    setRecords(res.records);
    setEditing(null);
    setNotice({
      type: "success",
      title: "Catatan berhasil diperbaiki",
      message: `${editing.armadaNopol} (${editing.trayekKode}) kini berstatus Dicatat dan bersih dari selisih.`,
    });
  }

  function handleHandoverShift() {
    const res = handoverShiftByDanru(
      user.nama,
      ROLE_LABELS[user.role],
      handoverNote.trim()
    );
    if (res.count === 0) {
      setNotice({
        type: "info",
        title: "Belum ada catatan baru untuk diserahkan",
        message:
          "Semua catatan bersih sudah berstatus Siap Diperiksa, atau masih menunggu perbaikan data Cek Ulang.",
      });
      return;
    }

    setRecords(res.records);
    setHandoverNote("");
    setNotice({
      type: "success",
      title: "Serah terima shift tercatat",
      message: `${res.count} catatan bersih diteruskan ke Staf Terminal (Siap Diperiksa).`,
    });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <Reveal variant="drop">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
            <span>
              <strong className="font-bold text-foreground tabular-nums">
                {records.length}
              </strong>{" "}
              catatan hari ini
            </span>
            {countCekUlang > 0 && (
              <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-[11px] font-bold text-destructive tabular-nums">
                {countCekUlang} cek ulang
              </span>
            )}
          </div>

          <Link
            href="/lapangan/input"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-umb-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-umb-navy-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-4" />
            Catat Keberangkatan
          </Link>
        </div>
      </Reveal>

      {notice && (
        <Alert
          className={`animate-in fade-in slide-in-from-top-1 duration-200 ${
            notice.type === "success"
              ? "border-umb-cyan/40 bg-accent/60 text-foreground"
              : "border-line bg-surface text-foreground"
          }`}
        >
          <CheckCircle2 className="size-4 text-umb-navy" />
          <AlertTitle className="font-semibold">{notice.title}</AlertTitle>
          <AlertDescription>{notice.message}</AlertDescription>
        </Alert>
      )}

      {/* Panel Serah Terima Shift khusus Danru / Administrator */}
      {canHandover && (
        <Reveal delay={40}>
          <Card className="gap-3 border border-line bg-surface py-3.5 shadow-2xs ring-0">
            <CardContent className="flex flex-col gap-3 px-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <ClipboardCheck className="size-4 text-umb-navy" />
                <h3 className="text-sm font-bold text-foreground">
                  Serah Terima Shift
                </h3>
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-umb-navy tabular-nums">
                  {countDicatat} siap
                </span>
                {countCekUlang > 0 && (
                  <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-[11px] font-bold text-destructive tabular-nums">
                    {countCekUlang} cek ulang
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                  placeholder="Catatan shift (opsional)"
                  maxLength={120}
                  className="h-10 rounded-xl border-line bg-surface-muted/50 text-xs sm:w-56"
                />
                <Button
                  type="button"
                  onClick={handleHandoverShift}
                  disabled={countDicatat === 0}
                  className="h-10 shrink-0 rounded-full bg-umb-navy px-4 text-xs font-semibold text-white hover:bg-umb-navy-hover"
                >
                  Serahkan Shift ({countDicatat})
                </Button>
              </div>
            </CardContent>
          </Card>
        </Reveal>
      )}

      {/* Toolbar Filter Status, Trayek & Pencarian */}
      <Reveal delay={70}>
        <Card className="gap-4 border border-line bg-surface py-4 shadow-2xs ring-0">
          <CardHeader className="space-y-3 px-5">
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab.key;
                const badgeNum =
                  tab.key === "cek-ulang"
                    ? countCekUlang
                    : tab.key === "dicatat"
                      ? countDicatat
                      : tab.key === "siap"
                        ? countSiap
                        : null;

                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? "border-umb-navy bg-umb-navy text-white"
                        : "border-line bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {badgeNum !== null && badgeNum > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          active
                            ? "bg-white/20 text-white"
                            : tab.key === "cek-ulang"
                              ? "bg-destructive/10 text-destructive"
                              : "bg-surface-muted text-foreground"
                        }`}
                      >
                        {badgeNum}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nopol armada, shelter, atau petugas..."
                  aria-label="Cari catatan data harian"
                  className="h-11 rounded-xl border-line bg-surface-muted/50 pl-10 text-sm"
                />
              </div>

              <SijakDropdown
                value={trayekFilter}
                onChange={setTrayekFilter}
                options={trayekOptions}
                ariaLabel="Saring berdasarkan rute"
                className="w-full sm:w-52"
              />
            </div>
          </CardHeader>

          <CardContent className="px-5">
            {filteredRecords.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-surface-muted/30 px-4 py-10 text-center">
                <p className="text-sm font-bold text-foreground">
                  Belum ada catatan yang cocok
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ubah filter status atau catat keberangkatan baru dari jalur.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setStatusFilter("semua");
                      setTrayekFilter("semua");
                      setSearchQuery("");
                    }}
                    className="h-10 rounded-xl text-xs font-semibold"
                  >
                    Reset Filter
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Tampilan Kartu khusus Mobile */}
                <div className="space-y-3 md:hidden">
                  {filteredRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className={`rounded-2xl border p-4 ${
                        rec.status === "Cek Ulang"
                          ? "border-destructive/40 bg-destructive/[0.03]"
                          : "border-line bg-surface"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-foreground tabular-nums">
                            {rec.armadaNopol}
                          </p>
                          <p className="text-xs font-semibold text-umb-navy">
                            {rec.trayekKode} &middot; {rec.shelterNama}
                          </p>
                        </div>
                        <DepartureStatusBadge status={rec.status} />
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-surface-muted/60 p-2.5 text-center text-xs">
                        <div>
                          <span className="block text-[10px] text-muted-foreground">
                            Jam Aktual
                          </span>
                          <strong className="font-bold text-foreground tabular-nums">
                            {rec.jamAktual}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] text-muted-foreground">
                            Penumpang
                          </span>
                          <strong className="font-bold text-foreground tabular-nums">
                            {rec.jumlahPenumpang} org
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] text-muted-foreground">
                            Waktu Server
                          </span>
                          <strong className="font-bold text-foreground tabular-nums">
                            {rec.waktuServer.slice(0, 5)}
                          </strong>
                        </div>
                      </div>

                      {rec.catatanValidasi && (
                        <p className="mt-2.5 flex items-start gap-1.5 text-xs font-medium text-destructive">
                          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                          <span>{rec.catatanValidasi}</span>
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span>
                          {ZONA_LABELS[rec.zona]} &middot; {rec.dicatatOleh}
                        </span>
                        {rec.status === "Cek Ulang" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(rec)}
                            className="h-10 rounded-full border-umb-navy px-4 text-xs font-semibold text-umb-navy"
                          >
                            <PencilLine className="size-3.5" />
                            Perbaiki
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tampilan Tabel Desktop */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        <th className="py-2.5 pr-3">Armada & Rute</th>
                        <th className="px-3 py-2.5">Shelter & Zona</th>
                        <th className="px-3 py-2.5">Jam Aktual</th>
                        <th className="px-3 py-2.5">Waktu Server</th>
                        <th className="px-3 py-2.5 text-right">Penumpang</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="py-2.5 pl-3 text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredRecords.map((rec) => (
                        <tr
                          key={rec.id}
                          className={`transition-colors hover:bg-surface-muted/40 ${
                            rec.status === "Cek Ulang"
                              ? "bg-destructive/[0.02]"
                              : ""
                          }`}
                        >
                          <td className="py-3 pr-3">
                            <p className="font-bold text-foreground tabular-nums">
                              {rec.armadaNopol}
                            </p>
                            <p className="text-[11px] font-semibold text-umb-navy">
                              {rec.trayekKode}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-medium text-foreground">
                              {rec.shelterNama}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {ZONA_LABELS[rec.zona]}
                            </p>
                          </td>
                          <td className="px-3 py-3 font-semibold text-foreground tabular-nums">
                            {rec.jamAktual}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground tabular-nums">
                            {rec.waktuServer}
                          </td>
                          <td className="px-3 py-3 text-right font-extrabold text-foreground tabular-nums">
                            {rec.jumlahPenumpang} org
                          </td>
                          <td className="px-3 py-3">
                            <DepartureStatusBadge status={rec.status} />
                            {rec.catatanValidasi && (
                              <p className="mt-1 max-w-[200px] text-[11px] leading-snug text-destructive">
                                {rec.catatanValidasi}
                              </p>
                            )}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            {rec.status === "Cek Ulang" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openEditModal(rec)}
                                className="h-9 rounded-lg border-umb-navy text-xs font-semibold text-umb-navy hover:bg-accent"
                              >
                                <PencilLine className="size-3.5" />
                                Perbaiki
                              </Button>
                            ) : (
                              <span className="text-[11px] text-muted-foreground">
                                {rec.dicatatOleh}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Reveal>

      {/* Modal Perbaikan Cepat Data Cek Ulang */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Perbaiki catatan keberangkatan"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 px-4 py-6"
          onClick={() => setEditing(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-in fade-in zoom-in-95 w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-2xl duration-150"
          >
            <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Perbaiki Catatan
                </h3>
                <p className="text-xs text-muted-foreground">
                  {editing.armadaNopol} &middot; {editing.trayekKode} &middot;{" "}
                  {editing.shelterNama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Tutup dialog"
                className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            </div>

            {editing.catatanValidasi && (
              <p className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                {editing.catatanValidasi}
              </p>
            )}

            <form onSubmit={handleSaveRepair} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="repair-jam"
                  className="text-xs font-semibold text-foreground"
                >
                  Jam Aktual Berangkat
                </Label>
                <SijakTimePicker
                  id="repair-jam"
                  value={editJam}
                  onChange={setEditJam}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="repair-pax"
                  className="text-xs font-semibold text-foreground"
                >
                  Jumlah Penumpang (batas wajar 1-{STANDARD_JAKLINGKO_CAPACITY}{" "}
                  orang)
                </Label>
                <Input
                  id="repair-pax"
                  type="number"
                  min={1}
                  max={STANDARD_JAKLINGKO_CAPACITY}
                  value={editPax}
                  onChange={(e) => {
                    setEditPax(e.target.value);
                    setEditError(null);
                  }}
                  className="h-11 rounded-xl border-line text-base font-bold tabular-nums"
                />
                {editError && (
                  <p className="text-xs font-medium text-destructive">
                    {editError}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(null)}
                  className="h-11 flex-1 rounded-xl text-xs font-semibold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="h-11 flex-1 rounded-xl bg-umb-navy text-xs font-semibold text-white hover:bg-umb-navy-hover"
                >
                  Simpan Perbaikan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DataHarianWithParams({ user }: { user: SijakUser }) {
  const searchParams = useSearchParams();
  const initialFilter = normalizeStatusFilter(searchParams.get("filter"));
  return (
    <DataHarianContent
      key={initialFilter}
      user={user}
      initialFilter={initialFilter}
    />
  );
}

export default function DataHarianPage() {
  const user = usePortalUser();
  if (!user) return null;
  return (
    <Suspense fallback={null}>
      <DataHarianWithParams user={user} />
    </Suspense>
  );
}
