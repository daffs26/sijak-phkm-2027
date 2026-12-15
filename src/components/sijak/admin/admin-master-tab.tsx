"use client";

import { useMemo, useState } from "react";
import { Bus, MapPin, PencilLine, Route, Search, Trash2 } from "lucide-react";
import {
  MobileFormToggleButton,
  type AdminBannerState,
} from "@/components/sijak/admin/admin-shared";
import {
  SijakDropdown,
  type DropdownOption,
} from "@/components/sijak/sijak-dropdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  STANDARD_JAKLINGKO_CAPACITY,
  ZONA_LABELS,
  addMasterArmada,
  addMasterShelter,
  addMasterTrayek,
  deleteMasterArmada,
  deleteMasterShelter,
  deleteMasterTrayek,
  updateMasterArmada,
  updateMasterShelter,
  updateMasterTrayek,
} from "@/lib/sijak-store";
import type { MasterDataState, ZonaJalur } from "@/types/sijak";

type MasterSubTab = "armada" | "trayek" | "shelter";

const ZONA_OPTIONS: DropdownOption[] = [
  { value: "jalur_khusus", label: ZONA_LABELS.jalur_khusus },
  { value: "jalur_umum", label: ZONA_LABELS.jalur_umum },
];

interface MasterSearchCardHeaderProps {
  title: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  searchAriaLabel: string;
  showMobileForm: boolean;
  addLabel: string;
  onToggleMobileForm: () => void;
}

function MasterSearchCardHeader({
  title,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  searchAriaLabel,
  showMobileForm,
  addLabel,
  onToggleMobileForm,
}: MasterSearchCardHeaderProps) {
  return (
    <CardHeader className="space-y-3 border-b border-line/70 pb-4">
      <div className="flex items-center justify-between gap-2">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <MobileFormToggleButton
          open={showMobileForm}
          addLabel={addLabel}
          onToggle={onToggleMobileForm}
        />
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchAriaLabel}
          className="h-10 rounded-full border-line bg-surface-muted/60 pl-8 text-xs focus-visible:bg-surface"
        />
      </div>
    </CardHeader>
  );
}

function MasterRowActions({
  itemLabel,
  isConfirmingDelete,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  itemLabel: string;
  isConfirmingDelete: boolean;
  onEdit: () => void;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  if (isConfirmingDelete) {
    return (
      <div className="flex shrink-0 items-center gap-1 rounded-full border border-destructive/30 bg-destructive/5 px-2 py-0.5">
        <button
          type="button"
          onClick={onConfirmDelete}
          className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-semibold text-white"
        >
          Hapus
        </button>
        <button
          type="button"
          onClick={onCancelDelete}
          className="rounded-full px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground"
        >
          Batal
        </button>
      </div>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Ubah ${itemLabel}`}
        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-muted hover:text-umb-navy"
      >
        <PencilLine className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onRequestDelete}
        aria-label={`Hapus ${itemLabel}`}
        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}

interface AdminMasterTabProps {
  master: MasterDataState;
  showMobileForm: boolean;
  onToggleMobileForm: () => void;
  onCloseMobileForm: () => void;
  onMasterChange: (master: MasterDataState) => void;
  onBanner: (banner: AdminBannerState) => void;
}

export function AdminMasterTab({
  master,
  showMobileForm,
  onToggleMobileForm,
  onCloseMobileForm,
  onMasterChange,
  onBanner,
}: AdminMasterTabProps) {
  const [subTab, setSubTab] = useState<MasterSubTab>("armada");
  const [armadaNopol, setArmadaNopol] = useState("");
  const [armadaOperator, setArmadaOperator] = useState("KWK Jaklingko");
  const [armadaTrayek, setArmadaTrayek] = useState("JAK-24");

  const [trayekKode, setTrayekKode] = useState("");
  const [trayekRute, setTrayekRute] = useState("");
  const [trayekJeda, setTrayekJeda] = useState("5");

  const [shelterNama, setShelterNama] = useState("");
  const [shelterZona, setShelterZona] = useState<ZonaJalur>("jalur_khusus");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const filteredArmada = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return master.armada;
    return master.armada.filter(
      (a) =>
        a.nopol.toLowerCase().includes(q) ||
        a.operator.toLowerCase().includes(q) ||
        a.defaultTrayek.toLowerCase().includes(q)
    );
  }, [master.armada, searchQuery]);

  const filteredTrayek = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return master.trayek;
    return master.trayek.filter(
      (t) =>
        t.kode.toLowerCase().includes(q) || t.rute.toLowerCase().includes(q)
    );
  }, [master.trayek, searchQuery]);

  const filteredShelter = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return master.shelter;
    return master.shelter.filter(
      (s) =>
        s.nama.toLowerCase().includes(q) ||
        ZONA_LABELS[s.defaultZona].toLowerCase().includes(q)
    );
  }, [master.shelter, searchQuery]);

  const trayekOptions: DropdownOption[] = useMemo(
    () =>
      master.trayek.map((t) => ({
        value: t.kode,
        label: t.kode,
        hint: t.rute,
      })),
    [master.trayek]
  );

  function resetEditing() {
    setEditingKey(null);
    setConfirmDeleteKey(null);
    setArmadaNopol("");
    setArmadaOperator("KWK Jaklingko");
    setArmadaTrayek("JAK-24");
    setTrayekKode("");
    setTrayekRute("");
    setTrayekJeda("5");
    setShelterNama("");
    setShelterZona("jalur_khusus");
  }

  function handleAddArmada(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanedNopol = armadaNopol.trim().toUpperCase();
    if (!cleanedNopol) {
      onBanner({
        tone: "error",
        title: "Nomor polisi wajib diisi",
        message: "Masukkan nomor polisi armada, contoh: B 2041 JKL.",
      });
      return;
    }

    const dup = master.armada.some(
      (a) =>
        a.nopol.toUpperCase() === cleanedNopol &&
        (!editingKey || a.nopol !== editingKey)
    );
    if (dup) {
      onBanner({
        tone: "error",
        title: "Armada sudah terdaftar",
        message: `Nomor polisi ${cleanedNopol} sudah ada di data master.`,
      });
      return;
    }

    const payload = {
      nopol: cleanedNopol,
      operator: armadaOperator.trim() || "KWK Jaklingko",
      defaultTrayek: armadaTrayek,
      kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
    };

    const updated = editingKey
      ? updateMasterArmada(editingKey, payload)
      : addMasterArmada(payload);
    onMasterChange(updated);
    resetEditing();
    onCloseMobileForm();
    onBanner({
      tone: "success",
      title: editingKey ? "Data bus diperbarui" : "Armada ditambahkan ke master",
      message: `${cleanedNopol} (${armadaTrayek}) langsung tersedia di form pencatatan lapangan.`,
    });
  }

  function handleAddTrayek(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanedKode = trayekKode.trim().toUpperCase();
    if (!cleanedKode || !trayekRute.trim()) {
      onBanner({
        tone: "error",
        title: "Kode dan lintasan rute wajib diisi",
        message: "Isi kode rute (misal JAK-74) beserta lintasan singkatnya.",
      });
      return;
    }

    const dup = master.trayek.some(
      (t) =>
        t.kode.toUpperCase() === cleanedKode &&
        (!editingKey || t.kode !== editingKey)
    );
    if (dup) {
      onBanner({
        tone: "error",
        title: "Kode rute sudah ada",
        message: `Rute ${cleanedKode} sudah terdaftar di Terminal Pulogadung.`,
      });
      return;
    }

    const jedaNum = Math.max(1, Number(trayekJeda) || 5);
    const payload = {
      kode: cleanedKode,
      rute: trayekRute.trim(),
      targetJedaMenit: jedaNum,
    };
    const updated = editingKey
      ? updateMasterTrayek(editingKey, payload)
      : addMasterTrayek(payload);
    onMasterChange(updated);
    resetEditing();
    onCloseMobileForm();
    onBanner({
      tone: "success",
      title: editingKey ? "Data rute diperbarui" : "Rute baru ditambahkan",
      message: `${cleanedKode} (${trayekRute.trim()}) siap dipilih petugas lapangan.`,
    });
  }

  function handleAddShelter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanedNama = shelterNama.trim();
    if (!cleanedNama) {
      onBanner({
        tone: "error",
        title: "Nama shelter wajib diisi",
        message: "Masukkan nama shelter atau titik keberangkatan baru.",
      });
      return;
    }

    const dup = master.shelter.some(
      (s) =>
        s.nama.toLowerCase() === cleanedNama.toLowerCase() &&
        (!editingKey || s.nama !== editingKey)
    );
    if (dup) {
      onBanner({
        tone: "error",
        title: "Shelter sudah terdaftar",
        message: `${cleanedNama} sudah ada di data master.`,
      });
      return;
    }

    const payload = {
      nama: cleanedNama,
      defaultZona: shelterZona,
    };
    const updated = editingKey
      ? updateMasterShelter(editingKey, payload)
      : addMasterShelter(payload);
    onMasterChange(updated);
    resetEditing();
    onCloseMobileForm();
    onBanner({
      tone: "success",
      title: editingKey ? "Data shelter diperbarui" : "Shelter baru ditambahkan",
      message: `${cleanedNama} (${ZONA_LABELS[shelterZona]}) langsung aktif di sistem.`,
    });
  }

  const subTabs = [
    { id: "armada", label: `Bus (${master.armada.length})`, icon: Bus },
    { id: "trayek", label: `Rute (${master.trayek.length})`, icon: Route },
    { id: "shelter", label: `Shelter (${master.shelter.length})`, icon: MapPin },
  ] as const;

  const formCardClass = `min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-5 ${
    showMobileForm ? "block" : "hidden lg:block"
  }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1.5 lg:inline-grid lg:w-auto">
          {subTabs.map((sub) => {
            const Icon = sub.icon;
            const active = subTab === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  setSubTab(sub.id);
                  setSearchQuery("");
                  resetEditing();
                  onCloseMobileForm();
                }}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors sm:px-4 ${
                  active
                    ? "bg-umb-navy text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{sub.label}</span>
              </button>
            );
          })}
        </div>
        <p className="hidden text-xs text-muted-foreground sm:block">
          Data baru langsung muncul di pilihan input petugas lapangan.
        </p>
      </div>

      {subTab === "armada" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className={formCardClass}>
            <CardHeader className="border-b border-line/70 pb-4">
              <CardTitle className="text-base font-semibold">
                {editingKey ? "Ubah Data Bus" : "Tambah Bus Baru"}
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
                  <Label htmlFor="m-operator" className="text-xs font-semibold">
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
                  <Label className="text-xs font-semibold">Rute Utama</Label>
                  <SijakDropdown
                    value={armadaTrayek}
                    onChange={setArmadaTrayek}
                    options={trayekOptions}
                    placeholder="Pilih rute"
                    ariaLabel="Pilih rute armada"
                  />
                </div>
                <div className="flex gap-2">
                  {editingKey && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetEditing();
                        onCloseMobileForm();
                      }}
                      className="h-11 rounded-full border-line px-4 text-xs font-semibold"
                    >
                      Batal
                    </Button>
                  )}
                  <Button
                    type="submit"
                    className="h-11 flex-1 rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                  >
                    {editingKey ? "Simpan Perubahan" : "Simpan Bus"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
            <MasterSearchCardHeader
              title={`Daftar Bus Terdaftar (${filteredArmada.length})`}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder="Cari nopol, operator, atau rute..."
              searchAriaLabel="Cari bus terdaftar"
              showMobileForm={showMobileForm}
              addLabel="+ Tambah Bus"
              onToggleMobileForm={onToggleMobileForm}
            />
            <CardContent className="divide-y divide-line pt-2 sm:grid sm:grid-cols-2 sm:gap-2.5 sm:divide-y-0 sm:pt-4">
              {filteredArmada.length === 0 ? (
                <p className="col-span-2 py-8 text-center text-xs text-muted-foreground">
                  Tidak ada bus yang cocok dengan pencarian ini.
                </p>
              ) : (
                filteredArmada.map((a) => (
                  <div
                    key={a.nopol}
                    className="py-3 first:pt-2 last:pb-1 sm:rounded-xl sm:border sm:border-line sm:bg-background/70 sm:p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-foreground tabular-nums">
                          {a.nopol}
                        </span>
                        <Badge
                          variant="outline"
                          className="shrink-0 border-line bg-surface font-semibold text-umb-navy"
                        >
                          {a.defaultTrayek}
                        </Badge>
                      </div>
                      <MasterRowActions
                        itemLabel={`bus ${a.nopol}`}
                        isConfirmingDelete={confirmDeleteKey === a.nopol}
                        onEdit={() => {
                          setEditingKey(a.nopol);
                          setArmadaNopol(a.nopol);
                          setArmadaOperator(a.operator);
                          setArmadaTrayek(a.defaultTrayek);
                          if (!showMobileForm) onToggleMobileForm();
                        }}
                        onRequestDelete={() => setConfirmDeleteKey(a.nopol)}
                        onCancelDelete={() => setConfirmDeleteKey(null)}
                        onConfirmDelete={() => {
                          onMasterChange(deleteMasterArmada(a.nopol));
                          setConfirmDeleteKey(null);
                          if (editingKey === a.nopol) resetEditing();
                          onBanner({
                            tone: "success",
                            title: "Bus dihapus dari daftar",
                            message: `${a.nopol} telah dihapus dari data master.`,
                          });
                        }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {a.operator} &middot; Kapasitas {a.kapasitasKursi} kursi
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {subTab === "trayek" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className={formCardClass}>
            <CardHeader className="border-b border-line/70 pb-4">
              <CardTitle className="text-base font-semibold">
                {editingKey ? "Ubah Data Rute" : "Tambah Rute Baru"}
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
                <div className="flex gap-2">
                  {editingKey && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetEditing();
                        onCloseMobileForm();
                      }}
                      className="h-11 rounded-full border-line px-4 text-xs font-semibold"
                    >
                      Batal
                    </Button>
                  )}
                  <Button
                    type="submit"
                    className="h-11 flex-1 rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                  >
                    {editingKey ? "Simpan Perubahan" : "Simpan Rute"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
            <MasterSearchCardHeader
              title={`Daftar Rute Terminal (${filteredTrayek.length})`}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder="Cari kode atau lintasan rute..."
              searchAriaLabel="Cari rute terminal"
              showMobileForm={showMobileForm}
              addLabel="+ Tambah Rute"
              onToggleMobileForm={onToggleMobileForm}
            />
            <CardContent className="divide-y divide-line pt-2">
              {filteredTrayek.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Tidak ada rute yang cocok dengan pencarian ini.
                </p>
              ) : (
                filteredTrayek.map((t) => (
                  <div
                    key={t.kode}
                    className="flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-1"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-umb-navy">
                        {t.kode}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t.rute}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge
                        variant="secondary"
                        className="font-semibold tabular-nums"
                      >
                        Jeda {t.targetJedaMenit} mnt
                      </Badge>
                      <MasterRowActions
                        itemLabel={`rute ${t.kode}`}
                        isConfirmingDelete={confirmDeleteKey === t.kode}
                        onEdit={() => {
                          setEditingKey(t.kode);
                          setTrayekKode(t.kode);
                          setTrayekRute(t.rute);
                          setTrayekJeda(String(t.targetJedaMenit));
                          if (!showMobileForm) onToggleMobileForm();
                        }}
                        onRequestDelete={() => setConfirmDeleteKey(t.kode)}
                        onCancelDelete={() => setConfirmDeleteKey(null)}
                        onConfirmDelete={() => {
                          onMasterChange(deleteMasterTrayek(t.kode));
                          setConfirmDeleteKey(null);
                          if (editingKey === t.kode) resetEditing();
                          onBanner({
                            tone: "success",
                            title: "Rute dihapus dari daftar",
                            message: `${t.kode} telah dihapus dari data master.`,
                          });
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {subTab === "shelter" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className={formCardClass}>
            <CardHeader className="border-b border-line/70 pb-4">
              <CardTitle className="text-base font-semibold">
                {editingKey ? "Ubah Data Shelter" : "Tambah Shelter Baru"}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <form onSubmit={handleAddShelter} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="m-shelter" className="text-xs font-semibold">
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
                <div className="flex gap-2">
                  {editingKey && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetEditing();
                        onCloseMobileForm();
                      }}
                      className="h-11 rounded-full border-line px-4 text-xs font-semibold"
                    >
                      Batal
                    </Button>
                  )}
                  <Button
                    type="submit"
                    className="h-11 flex-1 rounded-full bg-umb-navy text-sm font-semibold text-white hover:bg-umb-navy-hover"
                  >
                    {editingKey ? "Simpan Perubahan" : "Simpan Shelter"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
            <MasterSearchCardHeader
              title={`Daftar Pos Shelter (${filteredShelter.length})`}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder="Cari nama shelter atau zona..."
              searchAriaLabel="Cari pos shelter"
              showMobileForm={showMobileForm}
              addLabel="+ Tambah Shelter"
              onToggleMobileForm={onToggleMobileForm}
            />
            <CardContent className="divide-y divide-line pt-2">
              {filteredShelter.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Tidak ada shelter yang cocok dengan pencarian ini.
                </p>
              ) : (
                filteredShelter.map((s) => (
                  <div
                    key={s.nama}
                    className="flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-1"
                  >
                    <span className="truncate text-sm font-semibold text-foreground">
                      {s.nama}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge
                        variant="outline"
                        className="border-line bg-surface font-semibold text-umb-navy"
                      >
                        {ZONA_LABELS[s.defaultZona]}
                      </Badge>
                      <MasterRowActions
                        itemLabel={`shelter ${s.nama}`}
                        isConfirmingDelete={confirmDeleteKey === s.nama}
                        onEdit={() => {
                          setEditingKey(s.nama);
                          setShelterNama(s.nama);
                          setShelterZona(s.defaultZona);
                          if (!showMobileForm) onToggleMobileForm();
                        }}
                        onRequestDelete={() => setConfirmDeleteKey(s.nama)}
                        onCancelDelete={() => setConfirmDeleteKey(null)}
                        onConfirmDelete={() => {
                          onMasterChange(deleteMasterShelter(s.nama));
                          setConfirmDeleteKey(null);
                          if (editingKey === s.nama) resetEditing();
                          onBanner({
                            tone: "success",
                            title: "Shelter dihapus dari daftar",
                            message: `${s.nama} telah dihapus dari data master.`,
                          });
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
