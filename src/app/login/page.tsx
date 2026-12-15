"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronDown,
  Eye,
  EyeOff,
  Info,
  Lock,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MonasSkyline } from "@/components/ui/monas-skyline";
import {
  DEMO_ACCOUNTS,
  DEMO_PASSWORD,
  ROLE_LABELS,
  authenticateUser,
  getSession,
  loginDemoRole,
} from "@/lib/session";
import type { SijakRole } from "@/types/sijak";
import { useIsClient } from "@/lib/use-is-client";

interface FeedbackState {
  type: "error" | "info";
  title: string;
  message: string;
}

const HIGHLIGHT_ITEMS = [
  {
    title: "Catat keberangkatan langsung di jalur",
    description:
      "Petugas mencatat nopol, rute, shelter, dan jumlah penumpang lewat ponsel.",
  },
  {
    title: "Serah terima shift tanpa selisih",
    description:
      "Sistem menandai kolom kosong atau selisih sebelum Danru meneruskan data ke Staf.",
  },
  {
    title: "Rekap UPTAJ dan pantau sanksi",
    description:
      "Pengawas membandingkan trafik hari ini dengan kemarin lalu mencatat pelanggaran.",
  },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const isClient = useIsClient();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failedCount, setFailedCount] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number>(0);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isSlidePaused, setIsSlidePaused] = useState(false);
  const [showDemoRoles, setShowDemoRoles] = useState(false);

  const existingSession = isClient ? getSession() : null;
  const statusParam = isClient
    ? new URLSearchParams(window.location.search).get("status")
    : null;
  const urlFeedback: FeedbackState | null =
    statusParam === "keluar"
      ? {
          type: "info",
          title: "Anda sudah keluar",
          message: "Masuk lagi kapan saja saat mulai bertugas.",
        }
      : statusParam === "sesi-habis"
        ? {
            type: "info",
            title: "Sesi sudah berakhir",
            message: "Silakan masuk lagi untuk melanjutkan.",
          }
        : null;
  const activeFeedback = feedback ?? urlFeedback;

  useEffect(() => {
    if (existingSession) {
      router.replace("/beranda");
      return;
    }
    router.prefetch("/beranda");
  }, [existingSession, router]);

  useEffect(() => {
    if (!isClient || existingSession || isSlidePaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HIGHLIGHT_ITEMS.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isClient, existingSession, isSlidePaused]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const now = Date.now();
    if (lockedUntil > now) {
      const sisaDetik = Math.ceil((lockedUntil - now) / 1000);
      setFeedback({
        type: "error",
        title: "Tunggu sebentar",
        message: `Terlalu sering gagal masuk. Coba lagi dalam ${sisaDetik} detik.`,
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    const result = authenticateUser(identifier, password, rememberMe);
    if (!result.ok) {
      const nextFail = failedCount + 1;
      setFailedCount(nextFail);
      if (nextFail >= 5) {
        setLockedUntil(Date.now() + 5000);
        setFailedCount(0);
      }
      setFeedback({
        type: "error",
        title: "Gagal masuk",
        message:
          result.message ??
          "NIP, email, atau kata sandi salah. Periksa lagi lalu coba masuk.",
      });
      setIsSubmitting(false);
      return;
    }

    router.push("/beranda");
  }

  function handleDemoLogin(role: SijakRole) {
    setFeedback(null);
    const demoAccount = DEMO_ACCOUNTS.find((acc) => acc.role === role);
    if (demoAccount) {
      setIdentifier(demoAccount.nip);
      setPassword(DEMO_PASSWORD);
    }
    const result = loginDemoRole(role, rememberMe);
    if (result.ok) {
      router.push("/beranda");
    }
  }

  function handleForgotPassword() {
    setFeedback({
      type: "info",
      title: "Lupa kata sandi?",
      message:
        "Minta Admin atau Staf Terminal Pulogadung mengatur ulang kata sandi akun Anda.",
    });
  }

  function handleNeedAccount() {
    setFeedback({
      type: "info",
      title: "Belum punya akun?",
      message:
        "Admin Terminal Pulogadung yang mendaftarkan akun baru. Bawa NIP dan jadwal shift Anda ke Admin.",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!isClient || existingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <p className="text-sm text-muted-foreground">Mengecek sesi masuk...</p>
      </main>
    );
  }

  const currentHighlight = HIGHLIGHT_ITEMS[activeSlide];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8 sm:px-6">
      {/* Latar terbelah 50% Biru UMB di atas & terang di bawah */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-umb-navy"
      />

      {/* Kartu Utama Split 2 Kolom dengan animasi masuk halus */}
      <main className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-line/80 bg-surface shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200 ease-out motion-reduce:animate-none md:grid-cols-2">
        {/* Kolom Kiri: Form Login Simpel */}
        <section className="flex flex-col justify-center bg-surface px-7 py-10 sm:px-11 sm:py-12">
          <div className="mb-7 text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Masuk
            </h1>
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              SIJAK &middot; Terminal Pulogadung
            </p>
          </div>

          {activeFeedback && (
            <Alert
              variant={
                activeFeedback.type === "error" ? "destructive" : "default"
              }
              className={`mb-5 animate-in fade-in slide-in-from-top-2 duration-300 ease-out motion-reduce:animate-none ${
                activeFeedback.type === "info"
                  ? "border-umb-cyan/40 bg-accent/60 text-foreground"
                  : "border-destructive/30 bg-destructive/5"
              }`}
            >
              {activeFeedback.type === "error" ? (
                <AlertCircle className="size-4" />
              ) : (
                <Info className="size-4 text-umb-navy" />
              )}
              <AlertTitle className="font-semibold">
                {activeFeedback.title}
              </AlertTitle>
              <AlertDescription>{activeFeedback.message}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label
                htmlFor="nip-or-email"
                className="text-xs font-semibold text-muted-foreground"
              >
                NIP atau Email
              </Label>
              <Input
                id="nip-or-email"
                type="text"
                autoComplete="username"
                maxLength={100}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="1994031501 atau petugas@dishub.jakarta.go.id"
                className="h-11 rounded-lg border-transparent bg-surface-muted px-3.5 text-sm text-foreground transition-[background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none placeholder:text-muted-foreground/70 hover:bg-surface-muted/80 focus-visible:border-umb-cyan focus-visible:bg-surface"
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="password"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Kata Sandi
                </Label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs font-semibold text-umb-navy transition-colors duration-200 hover:text-umb-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Lupa kata sandi?
                </button>
              </div>

              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  maxLength={72}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ketik kata sandi"
                  className="h-11 rounded-lg border-transparent bg-surface-muted px-3.5 pr-11 text-sm text-foreground transition-[background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none placeholder:text-muted-foreground/70 hover:bg-surface-muted/80 focus-visible:border-umb-cyan focus-visible:bg-surface"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors duration-150 hover:text-foreground motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <Checkbox
                id="remember-session"
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
              />
              <Label
                htmlFor="remember-session"
                className="cursor-pointer text-xs font-medium text-muted-foreground"
              >
                Tetap masuk di perangkat ini
              </Label>
            </div>

            <div className="pt-1.5">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-lg bg-umb-navy text-sm font-semibold text-white shadow-sm transition-[background-color,transform] duration-150 hover:bg-umb-navy-hover active:scale-[0.99] motion-reduce:transform-none motion-reduce:transition-none"
              >
                <Lock className="size-4" />
                {isSubmitting ? "Sedang masuk..." : "Masuk"}
              </Button>
            </div>
          </form>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            Belum punya akun?{" "}
            <button
              type="button"
              onClick={handleNeedAccount}
              className="font-semibold text-umb-navy underline-offset-4 transition-colors duration-200 hover:text-umb-cyan hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Hubungi Admin Terminal
            </button>
          </p>

          {/* Toggle Ringkas Uji Coba 5 Peran */}
          <div className="mt-6 border-t border-line pt-3">
            <button
              type="button"
              onClick={() => setShowDemoRoles((prev) => !prev)}
              aria-expanded={showDemoRoles}
              className="flex min-h-9 w-full items-center justify-between text-xs font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Masuk cepat (uji 5 peran)</span>
              <ChevronDown
                className={`size-4 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                  showDemoRoles ? "rotate-180" : ""
                }`}
              />
            </button>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
                showDemoRoles
                  ? "mt-2.5 grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {(Object.keys(ROLE_LABELS) as SijakRole[]).map((role) => (
                    <Button
                      key={role}
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => handleDemoLogin(role)}
                      className="min-h-8 border-line bg-surface-muted/70 px-2.5 text-[11px] font-medium text-foreground transition-[background-color,border-color,color] duration-150 hover:border-umb-navy motion-reduce:transition-none hover:bg-accent hover:text-umb-navy"
                    >
                      {ROLE_LABELS[role]}
                    </Button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Sandi demo: <code className="font-semibold">{DEMO_PASSWORD}</code>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Kolom Kanan: Ilustrasi Monas + Highlight Ringkas & Halus */}
        <aside
          onMouseEnter={() => setIsSlidePaused(true)}
          onMouseLeave={() => setIsSlidePaused(false)}
          className="hidden flex-col items-center justify-between bg-surface-muted px-8 py-10 text-center md:flex"
        >
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-umb-navy shadow-md transition-transform duration-200 ease-out hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none">
            <MonasSkyline />
          </div>

          <div
            key={activeSlide}
            className="my-6 max-w-xs animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out motion-reduce:animate-none"
          >
            <h2 className="text-base font-bold tracking-tight text-foreground">
              {currentHighlight.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {currentHighlight.description}
            </p>
          </div>

          {/* Indikator Bar Smooth (Melebar saat Aktif) */}
          <div
            className="flex items-center justify-center gap-2"
            role="tablist"
            aria-label="Sorotan fitur SIJAK"
          >
            {HIGHLIGHT_ITEMS.map((item, idx) => (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={activeSlide === idx}
                aria-label={`Sorotan ${idx + 1}: ${item.title}`}
                onClick={() => setActiveSlide(idx)}
                className="flex min-h-8 items-center px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out motion-reduce:transition-none ${
                    activeSlide === idx
                      ? "w-10 bg-umb-navy"
                      : "w-5 bg-slate-300 hover:bg-slate-400"
                  }`}
                />
              </button>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}
