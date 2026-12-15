"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Bus,
  CalendarClock,
  CheckCircle2,
  Database,
  KeyRound,
  MapPin,
  RotateCcw,
  Route,
  UserCheck,
  UserPlus,
  Users,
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEMO_PASSWORD, ROLE_LABELS } from "@/lib/session";
import {
  STANDARD_JAKLINGKO_CAPACITY,
  ZONA_LABELS,
  addManagedUser,
  addMasterArmada,
  addMasterShelter,
  addMasterTrayek,
  addShiftReplacement,
  appendStatusLog,
  completeShiftReplacement,
  getManagedUsers,
  getMasterData,
  getShiftReplacements,
  resetAllSijakData,
  toggleManagedUserStatus,
} from "@/lib/sijak-store";
import type {
  ManagedUser,
  MasterDataState,
  ShiftPenggantiRecord,
  SijakRole,
  SijakUser,
  ZonaJalur,
} from "@/types/sijak";

type AdminTab = "pengguna" | "master" | "shift" | "profil";
type MasterSubTab = "armada" | "trayek" | "shelter";

const ROLE_OPTIONS: DropdownOption[] = (
  Object.keys(ROLE_LABELS) as SijakRole[]
).map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

const ZONA_OPTIONS: DropdownOption[] = [
  { value: "jalur_khusus", label: ZONA_LABELS.jalur_khusus },
  { value: "jalur_umum", label: ZONA_LABELS.jalur_umum },
];

const SHIFT_OPTIONS: DropdownOption[] = [
  { value: "Shift Pagi (05.00 - 14.00)", label: "Shift Pagi (05.00 - 14.00)" },
  {
    value: "Shift Siang (14.00 - 22.00)",
    label: "Shift Siang (14.00 - 22.00)",
  },
];

const ALASAN_OPTIONS: DropdownOption[] = [
  { value: "Cuti", label: "Cuti" },
  { value: "Sakit", label: "Sakit" },
  { value: "Libur", label: "Libur" },
];

interface AdminBanner {
  type: "success" | "error";
  title: string;
  message: string;
}

function AdminContent({ user }: { user: SijakUser }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("pengguna");
  const [masterSubTab, setMasterSubTab] = useState<MasterSubTab>("armada");

  const [users, setUsers] = useState<ManagedUser[]>(() => getManagedUsers());
  const [master, setMaster] = useState<MasterDataState>(() => getMasterData());
  const [replacements, setReplacements] = useState<ShiftPenggantiRecord[]>(() =>
    getShiftReplacements()
  );
  const [banner, setBanner] = useState<AdminBanner | null>(null);

  const [newNip, setNewNip] = useState("");
  const [newNama, setNewNama] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<SijakRole>("petugas_lapangan");
  const [newJabatan, setNewJabatan] = useState("");

  const [armadaNopol, setArmadaNopol] = useState("");
  const [armadaOperator, setArmadaOperator] = useState("KWK Jaklingko");
  const [armadaTrayek, setArmadaTrayek] = useState("JAK-24");

  const [trayekKode, setTrayekKode] = useState("");
  const [trayekRute, setTrayekRute] = useState("");
  const [trayekJeda, setTrayekJeda] = useState("5");

  const [shelterNama, setShelterNama] = useState("");
  const [shelterZona, setShelterZona] = useState<ZonaJalur>("jalur_khusus");

  const [repShift, setRepShift] = useState("Shift Siang (14.00 - 22.00)");
  const [repAsli, setRepAsli] = useState("");
  const [repAlasan, setRepAlasan] = useState<"Cuti" | "Sakit" | "Libur">(
    "Cuti"
  );
  const [repPengganti, setRepPengganti] = useState("");
  const [repShelter, setRepShelter] = useState("Shelter Timur 1");

  const [confirmReset, setConfirmReset] = useState(false);
  const [showMobileForm, setShowMobileForm] = useState(false);

  const trayekOptions: DropdownOption[] = useMemo(
    () =>
      master.trayek.map((t) => ({
        value: t.kode,
        label: t.kode,
        hint: t.rute,
      })),
    [master.trayek]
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

  const activeUsersCount = users.filter((u) => u.aktif).length;
  const activeReplacementsCount = replacements.filter(
    (r) => r.status === "Aktif"
  ).length;

  function handleAddUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newNip.trim() || !newNama.trim() || !newEmail.trim()) {
      setBanner({
        type: "error",
        title: "Data akun belum lengkap",
        message: "Isi NIP, nama lengkap, dan alamat email petugas.",
      });
      return;
    }

    const dupNip = users.some(
      (u) => u.nip.toLowerCase() === newNip.trim().toLowerCase()
    );
    const dupEmail = users.some(
      (u) => u.email.toLowerCase() === newEmail.trim().toLowerCase()
    );
    if (dupNip || dupEmail) {
      setBanner({
        type: "error",
        title: "NIP atau email sudah terdaftar",
        message: "Gunakan NIP dan email dinas yang belum terdaftar di sistem.",
      });
      return;
    }

    const updated = addManagedUser({
      nip: newNip.trim(),
      nama: newNama.trim(),
      email: newEmail.trim().toLowerCase(),
      role: newRole,
      jabatan: newJabatan.trim() || ROLE_LABELS[newRole],
      terminal: user.terminal,
    });

    appendStatusLog(
      user.nama,
      user.jabatan,
      "Tambah Akun Petugas",
      `${newNama.trim()} (${ROLE_LABELS[newRole]}) ditambahkan ke sistem.`
    );

    setUsers(updated);
    setNewNip("");
    setNewNama("");
    setNewEmail("");
    setNewJabatan("");
    setShowMobileForm(false);
    setBanner({
      type: "success",
      title: "Akun petugas berhasil ditambahkan",
      message: `Hak akses ${ROLE_LABELS[newRole]} aktif dan bisa langsung masuk memakai sandi awal: ${DEMO_PASSWORD}.`,
    });
  }

  function handleToggleUser(target: ManagedUser) {
    const updated = toggleManagedUserStatus(target.id);
    setUsers(updated);
    setBanner({
      type: "success",
      title: target.aktif ? "Akun dinonaktifkan" : "Akun diaktifkan kembali",
      message: `Status akses untuk ${target.nama} (${target.nip}) telah diperbarui.`,
    });
  }

  function handleResetPassword(target: ManagedUser) {
    appendStatusLog(
      user.nama,
      user.jabatan,
      "Reset Sandi Akun",
      `Sandi akun ${target.nama} (${target.nip}) direset ke sandi sementara terminal.`
    );
    setBanner({
      type: "success",
      title: "Sandi akun direset",
      message: `Sandi untuk ${target.nama} disetel ulang ke sandi sementara (${DEMO_PASSWORD}).`,
    });
  }

  function handleAddArmada(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanedNopol = armadaNopol.trim().toUpperCase();
    if (!cleanedNopol) {
      setBanner({
        type: "error",
        title: "Nomor polisi wajib diisi",
        message: "Masukkan nomor polisi armada, contoh: B 2041 JKL.",
      });
      return;
    }

    if (master.armada.some((a) => a.nopol.toUpperCase() === cleanedNopol)) {
      setBanner({
        type: "error",
        title: "Armada sudah terdaftar",
        message: `Nomor polisi ${cleanedNopol} sudah ada di data master.`,
      });
      return;
    }

    const updated = addMasterArmada({
      nopol: cleanedNopol,
      operator: armadaOperator.trim() || "KWK Jaklingko",
      defaultTrayek: armadaTrayek,
      kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
    });
    setMaster(updated);
    setArmadaNopol("");
    setShowMobileForm(false);
    setBanner({
      type: "success",
      title: "Armada ditambahkan ke master",
      message: `${cleanedNopol} (${armadaTrayek}) langsung tersedia di form pencatatan lapangan.`,
    });
  }

  function handleAddTrayek(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanedKode = trayekKode.trim().toUpperCase();
    if (!cleanedKode || !trayekRute.trim()) {
      setBanner({
        type: "error",
        title: "Kode dan lintasan rute wajib diisi",
        message: "Isi kode rute (misal JAK-74) beserta lintasan singkatnya.",
      });
      return;
    }

    if (master.trayek.some((t) => t.kode.toUpperCase() === cleanedKode)) {
      setBanner({
        type: "error",
        title: "Kode rute sudah ada",
        message: `Rute ${cleanedKode} sudah terdaftar di Terminal Pulogadung.`,
      });
      return;
    }

    const jedaNum = Math.max(1, Number(trayekJeda) || 5);
    const updated = addMasterTrayek({
      kode: cleanedKode,
      rute: trayekRute.trim(),
      targetJedaMenit: jedaNum,
    });
    setMaster(updated);
    setTrayekKode("");
    setTrayekRute("");
    setTrayekJeda("5");
    setShowMobileForm(false);
    setBanner({
      type: "success",
      title: "Rute baru ditambahkan",
      message: `${cleanedKode} (${trayekRute.trim()}) siap dipilih petugas lapangan.`,
    });
  }

  function handleAddShelter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanedNama = shelterNama.trim();
    if (!cleanedNama) {
      setBanner({
        type: "error",
        title: "Nama shelter wajib diisi",
        message: "Masukkan nama shelter atau titik keberangkatan baru.",
      });
      return;
    }

    const updated = addMasterShelter({
      nama: cleanedNama,
      defaultZona: shelterZona,
    });
    setMaster(updated);
    setShelterNama("");
    setShowMobileForm(false);
    setBanner({
      type: "success",
      title: "Shelter baru ditambahkan",
      message: `${cleanedNama} (${ZONA_LABELS[shelterZona]}) langsung aktif di sistem.`,
    });
  }

  function handleAddReplacement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!repAsli.trim() || !repPengganti.trim()) {
      setBanner({
        type: "error",
        title: "Nama petugas belum lengkap",
        message: "Isi nama petugas yang berhalangan dan nama petugas pengganti.",
      });
      return;
    }

    const updated = addShiftReplacement({
      tanggal: "Hari ini",
      shift: repShift,
      petugasAsli: repAsli.trim(),
      alasan: repAlasan,
      petugasPengganti: repPengganti.trim(),
      posShelter: repShelter,
    });

    appendStatusLog(
      user.nama,
      user.jabatan,
      "Atur Petugas Pengganti",
      `${repPengganti.trim()} menggantikan ${repAsli.trim()} (${repAlasan}) di ${repShelter}.`
    );

    setReplacements(updated);
    setRepAsli("");
    setRepPengganti("");
    setShowMobileForm(false);
    setBanner({
      type: "success",
      title: "Penugasan pengganti disimpan",
      message: `${repPengganti.trim()} dijadwalkan menjaga ${repShelter} pada ${repShift}.`,
    });
  }

  function handleCompleteReplacement(item: ShiftPenggantiRecord) {
    const updated = completeShiftReplacement(item.id);
    setReplacements(updated);
    setBanner({
      type: "success",
      title: "Shift pengganti selesai",
      message: `Penugasan ${item.petugasPengganti} di ${item.posShelter} ditandai selesai.`,
    });
  }

  function handleConfirmResetData() {
    resetAllSijakData();
    setUsers(getManagedUsers());
    setMaster(getMasterData());
    setReplacements(getShiftReplacements());
    setConfirmReset(false);
    setBanner({
      type: "success",
      title: "Data contoh dikembalikan ke kondisi awal",
      message:
        "Seluruh catatan keberangkatan, pelanggaran, master data, dan shift kembali ke data awal Terminal Pulogadung.",
    });
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof Users }> = [
    { id: "pengguna", label: "Pengguna", icon: Users },
    { id: "master", label: "Data Master", icon: Database },
    { id: "shift", label: "Shift", icon: CalendarClock },
    { id: "profil", label: "Profil", icon: UserCheck },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-4 sm:space-y-5">
      <Reveal variant="drop" delay={0}>
        <Card className="rounded-2xl border-line bg-surface py-0 shadow-2xs">
          <CardContent className="grid grid-cols-2 divide-y divide-line p-0 md:grid-cols-4 md:divide-x md:divide-y-0">
            <div className="p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Akun Aktif
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-umb-navy">
                <AnimatedMetricText value={String(activeUsersCount)} />
              </p>
            </div>

            <div className="p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Master Armada
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                <AnimatedMetricText value={String(master.armada.length)} />
              </p>
            </div>

            <div className="p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Rute & Shelter
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                <AnimatedMetricText
                  value={`${master.trayek.length} / ${master.shelter.length}`}
                />
              </p>
            </div>

            <div className="p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Pengganti Shift
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                <AnimatedMetricText value={String(activeReplacementsCount)} />
              </p>
            </div>
          </CardContent>
        </Card>
      </Reveal>
    
      <Reveal variant="rise" delay={50}>
        <div
          role="tablist"
          aria-label="Menu pengelolaan admin"
          className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto rounded-2xl border border-line bg-surface p-2 sm:flex-wrap sm:overflow-visible"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setShowMobileForm(false);
                  setBanner(null);
                }}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "bg-umb-navy text-white"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </Reveal>

      {banner && (
        <Alert
          variant={banner.type === "error" ? "destructive" : "default"}
          className={
            banner.type === "success"
              ? "rounded-2xl border-umb-navy/20 bg-accent/60 text-umb-navy"
              : "rounded-2xl"
          }
        >
          {banner.type === "error" ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-umb-navy" />
          )}
          <AlertTitle className="font-semibold">{banner.title}</AlertTitle>
          <AlertDescription>{banner.message}</AlertDescription>
        </Alert>
      )}

      {activeTab === "pengguna" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card
            className={`min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-5 ${
              showMobileForm ? "block" : "hidden lg:block"
            }`}
          >
            <CardHeader className="border-b border-line/70 pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                <UserPlus className="h-4 w-4 text-umb-navy" />
                Tambah Akun Petugas
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <form onSubmit={handleAddUser} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="admin-nip" className="text-xs font-semibold">
                    NIP / Nomor Petugas
                  </Label>
                  <Input
                    id="admin-nip"
                    value={newNip}
                    onChange={(e) => setNewNip(e.target.value)}
                    placeholder="Contoh: 1995081206"
                    className="h-11 rounded-xl border-line bg-surface tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="admin-nama" className="text-xs font-semibold">
                    Nama Lengkap
                  </Label>
                  <Input
                    id="admin-nama"
                    value={newNama}
                    onChange={(e) => setNewNama(e.target.value)}
                    placeholder="Nama petugas"
                    className="h-11 rounded-xl border-line bg-surface"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="admin-email"
                    className="text-xs font-semibold"
                  >
                    Email Dinas
                  </Label>
                  <Input
                    id="admin-email"
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="nama@dishub.jakarta.go.id"
                    className="h-11 rounded-xl border-line bg-surface"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Peran Akses</Label>
                  <SijakDropdown
                    value={newRole}
                    onChange={(val) => setNewRole(val as SijakRole)}
                    options={ROLE_OPTIONS}
                    placeholder="Pilih peran"
                    ariaLabel="Pilih peran akun"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="admin-jabatan"
                    className="text-xs font-semibold"
                  >
                    Jabatan (Opsional)
                  </Label>
                  <Input
                    id="admin-jabatan"
                    value={newJabatan}
                    onChange={(e) => setNewJabatan(e.target.value)}
                    placeholder="Contoh: Anggota Checker Shift Siang"
                    className="h-11 rounded-xl border-line bg-surface"
                  />
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                >
                  Simpan Akun Baru
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-line/70 pb-4">
              <CardTitle className="text-base font-semibold text-foreground">
                Daftar Akun Petugas ({users.length})
              </CardTitle>
              <Button
                type="button"
                size="sm"
                variant={showMobileForm ? "outline" : "default"}
                onClick={() => setShowMobileForm((prev) => !prev)}
                className={`h-9 rounded-full px-3.5 text-xs font-semibold lg:hidden ${
                  showMobileForm
                    ? "border-line bg-surface text-foreground"
                    : "bg-umb-navy text-white hover:bg-umb-navy-hover"
                }`}
              >
                {showMobileForm ? "Tutup Form" : "+ Akun"}
              </Button>
            </CardHeader>
            <CardContent className="divide-y divide-line pt-2">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-col gap-2.5 py-3.5 first:pt-2 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {u.nama}
                      </span>
                      <Badge
                        variant={u.aktif ? "default" : "secondary"}
                        className={
                          u.aktif
                            ? "bg-accent font-semibold text-umb-navy"
                            : "font-semibold text-muted-foreground"
                        }
                      >
                        {u.aktif ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {ROLE_LABELS[u.role]} · NIP{" "}
                      <span className="tabular-nums">{u.nip}</span>
                    </p>
                    <p className="hidden text-[11px] text-muted-foreground sm:block">
                      {u.email}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleResetPassword(u)}
                      className="h-10 rounded-full border-line bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted sm:h-9"
                    >
                      <KeyRound className="mr-1.5 h-3.5 w-3.5 text-umb-navy" />
                      Reset Sandi
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleUser(u)}
                      className={`h-10 rounded-full px-3 text-xs font-semibold sm:h-9 ${
                        u.aktif
                          ? "border-destructive/30 bg-surface text-destructive hover:bg-destructive/10"
                          : "border-umb-navy/30 bg-surface text-umb-navy hover:bg-accent"
                      }`}
                    >
                      {u.aktif ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "master" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {(
                [
                  { id: "armada", label: `Armada (${master.armada.length})`, icon: Bus },
                  { id: "trayek", label: `Rute (${master.trayek.length})`, icon: Route },
                  { id: "shelter", label: `Shelter (${master.shelter.length})`, icon: MapPin },
                ] as const
              ).map((sub) => {
                const Icon = sub.icon;
                const active = masterSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setMasterSubTab(sub.id);
                      setShowMobileForm(false);
                    }}
                    className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-umb-navy text-white"
                        : "border border-line bg-surface text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {sub.label}
                  </button>
                );
              })}
            </div>
            <p className="hidden text-xs text-muted-foreground sm:block">
              Data baru langsung tampil di form Catat Keberangkatan & Pelanggaran.
            </p>
          </div>

          {masterSubTab === "armada" && (
            <div className="grid gap-5 lg:grid-cols-12">
              <Card
                className={`min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-5 ${
                  showMobileForm ? "block" : "hidden lg:block"
                }`}
              >
                <CardHeader className="border-b border-line/70 pb-4">
                  <CardTitle className="text-base font-semibold">
                    Tambah Armada Jaklingko
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5">
                  <form onSubmit={handleAddArmada} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="m-nopol" className="text-xs font-semibold">
                        Nomor Polisi
                      </Label>
                      <Input
                        id="m-nopol"
                        value={armadaNopol}
                        onChange={(e) => setArmadaNopol(e.target.value)}
                        placeholder="Contoh: B 2041 JKL"
                        className="h-11 rounded-xl border-line uppercase"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="m-operator"
                        className="text-xs font-semibold"
                      >
                        Operator Mitra
                      </Label>
                      <Input
                        id="m-operator"
                        value={armadaOperator}
                        onChange={(e) => setArmadaOperator(e.target.value)}
                        placeholder="KWK Jaklingko / Mikrolet Mitra"
                        className="h-11 rounded-xl border-line"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">
                        Rute Utama
                      </Label>
                      <SijakDropdown
                        value={armadaTrayek}
                        onChange={setArmadaTrayek}
                        options={trayekOptions}
                        placeholder="Pilih rute"
                        ariaLabel="Pilih rute armada"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="h-11 w-full rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                    >
                      Simpan Armada
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-line/70 pb-4">
                  <CardTitle className="text-base font-semibold">
                    Daftar Armada Terdaftar
                  </CardTitle>
                  <Button
                    type="button"
                    size="sm"
                    variant={showMobileForm ? "outline" : "default"}
                    onClick={() => setShowMobileForm((prev) => !prev)}
                    className={`h-9 rounded-full px-3.5 text-xs font-semibold lg:hidden ${
                      showMobileForm
                        ? "border-line bg-surface text-foreground"
                        : "bg-umb-navy text-white hover:bg-umb-navy-hover"
                    }`}
                  >
                    {showMobileForm ? "Tutup Form" : "+ Armada"}
                  </Button>
                </CardHeader>
                <CardContent className="divide-y divide-line pt-2 sm:grid sm:grid-cols-2 sm:gap-2.5 sm:divide-y-0 sm:pt-4">
                  {master.armada.map((a) => (
                    <div
                      key={a.nopol}
                      className="py-3 first:pt-2 last:pb-1 sm:rounded-xl sm:border sm:border-line sm:bg-background/70 sm:p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold tabular-nums text-foreground">
                          {a.nopol}
                        </span>
                        <Badge
                          variant="outline"
                          className="border-line bg-surface font-semibold text-umb-navy"
                        >
                          {a.defaultTrayek}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {a.operator} · Kapasitas {a.kapasitasKursi} kursi
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {masterSubTab === "trayek" && (
            <div className="grid gap-5 lg:grid-cols-12">
              <Card
                className={`min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-5 ${
                  showMobileForm ? "block" : "hidden lg:block"
                }`}
              >
                <CardHeader className="border-b border-line/70 pb-4">
                  <CardTitle className="text-base font-semibold">
                    Tambah Rute Baru
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5">
                  <form onSubmit={handleAddTrayek} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="m-kode" className="text-xs font-semibold">
                        Kode Rute
                      </Label>
                      <Input
                        id="m-kode"
                        value={trayekKode}
                        onChange={(e) => setTrayekKode(e.target.value)}
                        placeholder="Contoh: JAK-74"
                        className="h-11 rounded-xl border-line uppercase"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-rute" className="text-xs font-semibold">
                        Lintasan Rute
                      </Label>
                      <Input
                        id="m-rute"
                        value={trayekRute}
                        onChange={(e) => setTrayekRute(e.target.value)}
                        placeholder="Terminal Pulogadung - Tujuan"
                        className="h-11 rounded-xl border-line"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-jeda" className="text-xs font-semibold">
                        Target Jeda Keberangkatan (Menit)
                      </Label>
                      <Input
                        id="m-jeda"
                        type="number"
                        min={1}
                        max={30}
                        value={trayekJeda}
                        onChange={(e) => setTrayekJeda(e.target.value)}
                        className="h-11 rounded-xl border-line tabular-nums"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="h-11 w-full rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                    >
                      Simpan Rute
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-line/70 pb-4">
                  <CardTitle className="text-base font-semibold">
                    Rute Resmi Terminal Pulogadung
                  </CardTitle>
                  <Button
                    type="button"
                    size="sm"
                    variant={showMobileForm ? "outline" : "default"}
                    onClick={() => setShowMobileForm((prev) => !prev)}
                    className={`h-9 rounded-full px-3.5 text-xs font-semibold lg:hidden ${
                      showMobileForm
                        ? "border-line bg-surface text-foreground"
                        : "bg-umb-navy text-white hover:bg-umb-navy-hover"
                    }`}
                  >
                    {showMobileForm ? "Tutup Form" : "+ Rute"}
                  </Button>
                </CardHeader>
                <CardContent className="divide-y divide-line pt-2">
                  {master.trayek.map((t) => (
                    <div
                      key={t.kode}
                      className="flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-1"
                    >
                      <div>
                        <p className="text-sm font-bold text-umb-navy">
                          {t.kode}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t.rute}
                        </p>
                      </div>
                      <Badge
                        variant="secondary"
                        className="shrink-0 tabular-nums font-semibold"
                      >
                        Jeda {t.targetJedaMenit} mnt
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {masterSubTab === "shelter" && (
            <div className="grid gap-5 lg:grid-cols-12">
              <Card
                className={`min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-5 ${
                  showMobileForm ? "block" : "hidden lg:block"
                }`}
              >
                <CardHeader className="border-b border-line/70 pb-4">
                  <CardTitle className="text-base font-semibold">
                    Tambah Pos Shelter
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5">
                  <form onSubmit={handleAddShelter} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="m-shelter"
                        className="text-xs font-semibold"
                      >
                        Nama Shelter / Pos
                      </Label>
                      <Input
                        id="m-shelter"
                        value={shelterNama}
                        onChange={(e) => setShelterNama(e.target.value)}
                        placeholder="Contoh: Shelter Utara 1"
                        className="h-11 rounded-xl border-line"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">
                        Zona Jalur Bawaan
                      </Label>
                      <SijakDropdown
                        value={shelterZona}
                        onChange={(val) => setShelterZona(val as ZonaJalur)}
                        options={ZONA_OPTIONS}
                        placeholder="Pilih zona"
                        ariaLabel="Pilih zona shelter"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="h-11 w-full rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                    >
                      Simpan Shelter
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-line/70 pb-4">
                  <CardTitle className="text-base font-semibold">
                    Daftar Shelter Aktif
                  </CardTitle>
                  <Button
                    type="button"
                    size="sm"
                    variant={showMobileForm ? "outline" : "default"}
                    onClick={() => setShowMobileForm((prev) => !prev)}
                    className={`h-9 rounded-full px-3.5 text-xs font-semibold lg:hidden ${
                      showMobileForm
                        ? "border-line bg-surface text-foreground"
                        : "bg-umb-navy text-white hover:bg-umb-navy-hover"
                    }`}
                  >
                    {showMobileForm ? "Tutup Form" : "+ Shelter"}
                  </Button>
                </CardHeader>
                <CardContent className="divide-y divide-line pt-2">
                  {master.shelter.map((s) => (
                    <div
                      key={s.nama}
                      className="flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-1"
                    >
                      <span className="text-sm font-semibold text-foreground">
                        {s.nama}
                      </span>
                      <Badge
                        variant="outline"
                        className="border-line bg-surface font-semibold text-umb-navy"
                      >
                        {ZONA_LABELS[s.defaultZona]}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {activeTab === "shift" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card
            className={`min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-5 ${
              showMobileForm ? "block" : "hidden lg:block"
            }`}
          >
            <CardHeader className="border-b border-line/70 pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <CalendarClock className="h-4 w-4 text-umb-navy" />
                Tetapkan Petugas Pengganti
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <form onSubmit={handleAddReplacement} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Jadwal Shift</Label>
                  <SijakDropdown
                    value={repShift}
                    onChange={setRepShift}
                    options={SHIFT_OPTIONS}
                    placeholder="Pilih shift"
                    ariaLabel="Pilih jadwal shift"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rep-asli" className="text-xs font-semibold">
                    Petugas Berhalangan
                  </Label>
                  <Input
                    id="rep-asli"
                    value={repAsli}
                    onChange={(e) => setRepAsli(e.target.value)}
                    placeholder="Nama petugas asli"
                    className="h-11 rounded-xl border-line"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Alasan</Label>
                  <SijakDropdown
                    value={repAlasan}
                    onChange={(val) =>
                      setRepAlasan(val as "Cuti" | "Sakit" | "Libur")
                    }
                    options={ALASAN_OPTIONS}
                    placeholder="Pilih alasan"
                    ariaLabel="Pilih alasan berhalangan"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="rep-pengganti"
                    className="text-xs font-semibold"
                  >
                    Petugas Pengganti
                  </Label>
                  <Input
                    id="rep-pengganti"
                    value={repPengganti}
                    onChange={(e) => setRepPengganti(e.target.value)}
                    placeholder="Nama petugas pengganti"
                    className="h-11 rounded-xl border-line"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Pos Shelter</Label>
                  <SijakDropdown
                    value={repShelter}
                    onChange={setRepShelter}
                    options={shelterOptions}
                    placeholder="Pilih pos shelter"
                    ariaLabel="Pilih pos shelter pengganti"
                  />
                </div>
                <Button
                  type="submit"
                  className="h-11 w-full rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                >
                  Simpan Penugasan Pengganti
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-line/70 pb-4">
              <CardTitle className="text-base font-semibold">
                Daftar Pengganti Shift ({replacements.length})
              </CardTitle>
              <Button
                type="button"
                size="sm"
                variant={showMobileForm ? "outline" : "default"}
                onClick={() => setShowMobileForm((prev) => !prev)}
                className={`h-9 rounded-full px-3.5 text-xs font-semibold lg:hidden ${
                  showMobileForm
                    ? "border-line bg-surface text-foreground"
                    : "bg-umb-navy text-white hover:bg-umb-navy-hover"
                }`}
              >
                {showMobileForm ? "Tutup Form" : "+ Pengganti"}
              </Button>
            </CardHeader>
            <CardContent className="divide-y divide-line pt-2">
              {replacements.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2.5 py-3.5 first:pt-2 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {item.petugasPengganti}
                      </span>
                      <Badge
                        className={
                          item.status === "Aktif"
                            ? "bg-umb-navy font-semibold text-white"
                            : "bg-accent font-semibold text-umb-navy"
                        }
                      >
                        {item.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Menggantikan{" "}
                      <strong className="text-foreground">
                        {item.petugasAsli}
                      </strong>{" "}
                      ({item.alasan}) · {item.posShelter}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.tanggal} · {item.shift}
                    </p>
                  </div>

                  {item.status === "Aktif" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleCompleteReplacement(item)}
                      className="h-9 rounded-full border-umb-navy/30 bg-surface px-3.5 text-xs font-semibold text-umb-navy hover:bg-accent"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      Tandai Selesai
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "profil" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-none lg:col-span-6">
            <CardHeader className="border-b border-line/70 pb-4">
              <CardTitle className="text-base font-semibold">
                Profil Akun Aktif
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-5 text-sm">
              <div className="flex justify-between gap-4 border-b border-line/60 pb-2.5">
                <span className="text-muted-foreground">Nama Lengkap</span>
                <span className="font-semibold text-foreground">
                  {user.nama}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b border-line/60 pb-2.5">
                <span className="text-muted-foreground">NIP</span>
                <span className="font-semibold tabular-nums text-foreground">
                  {user.nip}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b border-line/60 pb-2.5">
                <span className="text-muted-foreground">Email Dinas</span>
                <span className="font-semibold text-foreground">
                  {user.email}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b border-line/60 pb-2.5">
                <span className="text-muted-foreground">Peran Sistem</span>
                <Badge className="bg-umb-navy font-semibold text-white">
                  {ROLE_LABELS[user.role]}
                </Badge>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Unit Kerja</span>
                <span className="font-semibold text-foreground">
                  {user.terminal}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-none lg:col-span-6">
            <CardHeader className="border-b border-line/70 pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                <RotateCcw className="h-4 w-4 text-umb-navy" />
                Reset Data Contoh Lokal
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Kembalikan seluruh data simulasi di browser ini ke kondisi
                awal.
              </p>

              {!confirmReset ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmReset(true)}
                  className="h-11 rounded-full border-destructive/40 bg-surface px-5 text-sm font-semibold text-destructive hover:bg-destructive/10"
                >
                  <RotateCcw className="mr-1.5 h-4 w-4" />
                  Reset Data Contoh ke Awal
                </Button>
              ) : (
                <div className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                  <p className="text-xs font-semibold text-destructive">
                    Konfirmasi: semua perubahan lokal di browser ini akan
                    dikembalikan ke data awal. Lanjutkan?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      onClick={handleConfirmResetData}
                      className="h-10 rounded-full bg-destructive px-4 text-xs font-semibold text-white hover:bg-destructive/90"
                    >
                      Ya, Reset Sekarang
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmReset(false)}
                      className="h-10 rounded-full border-line bg-surface px-4 text-xs font-semibold text-foreground"
                    >
                      Batal
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const user = usePortalUser();
  if (!user) return null;
  return <AdminContent user={user} />;
}
