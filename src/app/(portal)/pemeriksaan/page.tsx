"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  History,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { usePortalUser } from "@/components/sijak/app-shell";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import { DepartureStatusBadge } from "@/components/sijak/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABELS } from "@/lib/session";
import {
  ZONA_LABELS,
  getDepartures,
  getStatusLogs,
  reviewDepartureByStaf,
  sendVerifiedToUptaj,
} from "@/lib/sijak-store";
import type {
  KeberangkatanRecord,
  SijakUser,
  StatusLogEntry,
} from "@/types/sijak";

type QueueFilter = "menunggu" | "diperiksa" | "cek-ulang" | "terkirim" | "semua";

const QUEUE_TABS: { key: QueueFilter; label: string }[] = [
  { key: "menunggu", label: "Menunggu Cek" },
  { key: "diperiksa", label: "Diperiksa" },
  { key: "cek-ulang", label: "Dikembalikan" },
  { key: "terkirim", label: "Terkirim" },
  { key: "semua", label: "Semua" },
];

function getInitialQueueFilter(): QueueFilter {
  if (typeof window === "undefined") return "menunggu";
  const param = new URLSearchParams(window.location.search).get("filter");
  if (
    param === "menunggu" ||
    param === "diperiksa" ||
    param === "cek-ulang" ||
    param === "terkirim" ||
    param === "semua"
  ) {
    return param;
  }
  return "menunggu";
}

function PemeriksaanContent({ user }: { user: SijakUser }) {
  const [records, setRecords] = useState<KeberangkatanRecord[]>(() =>
    getDepartures()
  );
  const [logs, setLogs] = useState<StatusLogEntry[]>(() => getStatusLogs());
  const [filter, setFilter] = useState<QueueFilter>(getInitialQueueFilter);
  const [uptajNote, setUptajNote] = useState("");
  const [notice, setNotice] = useState<{
    title: string;
    message: string;
    showReportLink?: boolean;
  } | null>(null);

  const [rejectTarget, setRejectTarget] = useState<KeberangkatanRecord | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (!rejectTarget) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setRejectTarget(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [rejectTarget]);

  const waitingCount = records.filter(
    (r) => r.status === "Siap Diperiksa" || r.status === "Dicatat"
  ).length;
  const verifiedCount = records.filter((r) => r.status === "Diperiksa").length;
  const sentCount = records.filter((r) => r.status === "Terkirim").length;

  const filteredQueue = useMemo(() => {
    return records.filter((rec) => {
      if (filter === "menunggu") {
        return rec.status === "Siap Diperiksa" || rec.status === "Dicatat";
      }
      if (filter === "diperiksa") return rec.status === "Diperiksa";
      if (filter === "cek-ulang") return rec.status === "Cek Ulang";
      if (filter === "terkirim") return rec.status === "Terkirim";
      return true;
    });
  }, [records, filter]);

  function handleApprove(rec: KeberangkatanRecord) {
    const res = reviewDepartureByStaf(
      rec.id,
      "Diperiksa",
      user.nama,
      ROLE_LABELS[user.role]
    );
    setRecords(res.records);
    setLogs(res.logs);
    setNotice({
      title: "Status berubah menjadi Diperiksa",
      message: `${rec.armadaNopol} (${rec.trayekKode}) lolos pemeriksaan dan siap dikirim ke UPTAJ.`,
    });
  }

  function handleConfirmReject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rejectTarget) return;
    const res = reviewDepartureByStaf(
      rejectTarget.id,
      "Cek Ulang",
      user.nama,
      ROLE_LABELS[user.role],
      rejectReason
    );
    setRecords(res.records);
    setLogs(res.logs);
    setNotice({
      title: "Notifikasi belum lengkap dikirim",
      message: `${rejectTarget.armadaNopol} dikembalikan ke regu lapangan untuk diperbaiki.`,
    });
    setRejectTarget(null);
    setRejectReason("");
  }

  function handleSendUptaj() {
    const res = sendVerifiedToUptaj(
      user.nama,
      ROLE_LABELS[user.role],
      uptajNote
    );
    if (res.sentCount === 0) {
      setNotice({
        title: "Belum ada data berstatus Diperiksa",
        message: "Periksa minimal satu catatan sebelum mengirim ke UPTAJ.",
      });
      return;
    }

    setRecords(res.records);
    setLogs(res.logs);
    setUptajNote("");
    setNotice({
      title: "Berhasil dikirim ke Dishub & UPTAJ",
      message: `${res.sentCount} catatan keberangkatan kini berstatus Terkirim dan masuk arsip laporan.`,
      showReportLink: true,
    });
  }

  return (
    <div className="space-y-5">
      <Reveal variant="drop">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              Pemeriksaan Staf Terminal
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Cek kelengkapan catatan regu, kembalikan jika kurang, lalu kirim
              ke Dishub & UPTAJ.
            </p>
          </div>

          <Link
            href="/laporan"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-foreground shadow-2xs transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          >
            <span>Buka Laporan UPTAJ</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </Reveal>

      {notice && (
        <Alert className="animate-in fade-in slide-in-from-top-1 border-umb-cyan/40 bg-accent/60 text-foreground duration-200">
          <CheckCircle2 className="size-4 text-umb-navy" />
          <AlertTitle className="font-semibold">{notice.title}</AlertTitle>
          <AlertDescription className="space-y-1.5">
            <p>{notice.message}</p>
            {notice.showReportLink && (
              <Link
                href="/laporan"
                className="inline-flex items-center gap-1 text-xs font-bold text-umb-navy hover:underline"
              >
                <span>Lihat & Ekspor Format UPTAJ</span>
                <ArrowRight className="size-3.5" />
              </Link>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Ringkasan Antrean + Panel Kirim UPTAJ */}
      <Reveal delay={60}>
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:col-span-5">
            <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0 sm:py-3.5">
              <CardContent className="px-3 sm:px-4">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  Menunggu
                </p>
                <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
                  <AnimatedMetricText value={String(waitingCount)} />
                </p>
              </CardContent>
            </Card>
            <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0 sm:py-3.5">
              <CardContent className="px-3 sm:px-4">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  Diperiksa
                </p>
                <p className="mt-1 text-xl font-extrabold text-umb-navy tabular-nums sm:text-2xl">
                  <AnimatedMetricText value={String(verifiedCount)} />
                </p>
              </CardContent>
            </Card>
            <Card className="gap-1 border border-line bg-surface py-3 shadow-xs ring-0 sm:py-3.5">
              <CardContent className="px-3 sm:px-4">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  Terkirim
                </p>
                <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
                  <AnimatedMetricText value={String(sentCount)} />
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="gap-2 border border-umb-navy/25 bg-surface py-3.5 shadow-xs ring-0 lg:col-span-7">
            <CardContent className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">
                  Kirim Rekap ke Dishub & UPTAJ
                </p>
                <Input
                  value={uptajNote}
                  onChange={(e) => setUptajNote(e.target.value)}
                  placeholder="Catatan kiriman (misal: Rekap sesi pagi)..."
                  maxLength={120}
                  className="mt-1.5 h-10 rounded-xl border-line bg-surface-muted/50 text-xs"
                />
              </div>

              <Button
                type="button"
                disabled={verifiedCount === 0}
                onClick={handleSendUptaj}
                className="h-11 shrink-0 rounded-xl bg-umb-navy px-4 text-xs font-semibold text-white hover:bg-umb-navy-hover sm:self-end"
              >
                <Send className="size-3.5" />
                Kirim UPTAJ ({verifiedCount})
              </Button>
            </CardContent>
          </Card>
        </div>
      </Reveal>

      {/* Antrean Pemeriksaan + Log Status */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Reveal delay={120} className="lg:col-span-8">
          <Card className="gap-4 border border-line bg-surface py-5 shadow-xs ring-0">
            <CardHeader className="space-y-3 px-5">
              <CardTitle className="text-base font-bold text-foreground">
                Antrean Catatan Lapangan
              </CardTitle>

              <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                {QUEUE_TABS.map((tab) => {
                  const active = filter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFilter(tab.key)}
                      className={`min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? "border-umb-navy bg-umb-navy text-white"
                          : "border-line bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent className="space-y-3 px-5">
              {filteredQueue.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface-muted/30 px-4 py-10 text-center">
                  <p className="text-sm font-bold text-foreground">
                    Tidak ada antrean di tab ini
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Pilih tab lain atau tunggu catatan baru dari petugas
                    lapangan.
                  </p>
                </div>
              ) : (
                filteredQueue.map((rec) => {
                  const canReview =
                    rec.status === "Siap Diperiksa" ||
                    rec.status === "Dicatat" ||
                    rec.status === "Cek Ulang";

                  return (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-line bg-surface p-4 transition-colors hover:bg-surface-muted/30"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-foreground tabular-nums">
                              {rec.armadaNopol}
                            </span>
                            <span className="text-xs font-bold text-umb-navy">
                              {rec.trayekKode}
                            </span>
                            <DepartureStatusBadge status={rec.status} />
                          </div>

                          <p className="text-xs text-muted-foreground">
                            {rec.shelterNama} ({ZONA_LABELS[rec.zona]}) &middot;
                            Jam {rec.jamAktual} &middot;{" "}
                            <strong className="font-bold text-foreground tabular-nums">
                              {rec.jumlahPenumpang} penumpang
                            </strong>
                          </p>

                          <p className="text-[11px] text-muted-foreground">
                            Dicatat oleh {rec.dicatatOleh} ({rec.waktuServer})
                          </p>

                          {rec.catatanValidasi && (
                            <p className="mt-1 flex items-start gap-1.5 text-xs font-medium text-destructive">
                              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                              <span>{rec.catatanValidasi}</span>
                            </p>
                          )}
                        </div>

                        {canReview && (
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRejectTarget(rec);
                                setRejectReason("");
                              }}
                              className="h-11 rounded-full border-line text-xs font-semibold text-foreground hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive sm:h-10 sm:rounded-xl"
                            >
                              <RotateCcw className="size-3.5" />
                              Kembalikan
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleApprove(rec)}
                              className="h-11 rounded-full bg-umb-navy text-xs font-semibold text-white hover:bg-umb-navy-hover sm:h-10 sm:rounded-xl"
                            >
                              <Check className="size-3.5" />
                              Diperiksa
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </Reveal>

        {/* Log Riwayat Status */}
        <Reveal delay={180} className="lg:col-span-4">
          <Card className="gap-3 border border-line bg-surface py-5 shadow-xs ring-0">
            <CardHeader className="flex flex-row items-center gap-2 px-5">
              <History className="size-4 text-umb-navy" />
              <CardTitle className="text-sm font-bold text-foreground">
                Log Riwayat Status
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3 px-5">
              {logs.slice(0, 8).map((entry) => (
                <div
                  key={entry.id}
                  className="border-b border-line pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-umb-navy">
                      {entry.aksi}
                    </span>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {entry.waktu}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-foreground">
                    {entry.detail}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {entry.pelaku} ({entry.peran})
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </Reveal>
      </div>

      {/* Modal Kembalikan Data / Notif Belum Lengkap */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kembalikan catatan untuk diperbaiki"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 px-4 py-6"
          onClick={() => setRejectTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-in fade-in zoom-in-95 w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-2xl duration-150"
          >
            <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Kembalikan ke Lapangan
                </h3>
                <p className="text-xs text-muted-foreground">
                  {rejectTarget.armadaNopol} &middot; {rejectTarget.trayekKode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                aria-label="Tutup dialog"
                className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="reject-reason"
                  className="text-xs font-semibold text-foreground"
                >
                  Alasan Belum Lengkap / Selisih
                </Label>
                <Input
                  id="reject-reason"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Contoh: Jumlah penumpang melebihi 9 kursi, cek ulang."
                  maxLength={140}
                  required
                  className="h-11 rounded-xl border-line text-sm"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRejectTarget(null)}
                  className="h-11 flex-1 rounded-xl text-xs font-semibold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="h-11 flex-1 rounded-xl bg-destructive text-xs font-semibold text-white hover:bg-destructive/90"
                >
                  Kirim Notif Perbaikan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PemeriksaanPage() {
  const user = usePortalUser();
  if (!user) return null;
  return <PemeriksaanContent user={user} />;
}
