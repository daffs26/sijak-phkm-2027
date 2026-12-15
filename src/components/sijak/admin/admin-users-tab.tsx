"use client";

import { useMemo, useState } from "react";
import { KeyRound, PencilLine, Search, UserPlus } from "lucide-react";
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
import { DEMO_PASSWORD, ROLE_LABELS } from "@/lib/session";
import {
  addManagedUser,
  appendStatusLog,
  toggleManagedUserStatus,
  updateManagedUser,
} from "@/lib/sijak-store";
import type { ManagedUser, SijakRole, SijakUser } from "@/types/sijak";

const ROLE_OPTIONS: DropdownOption[] = (
  Object.keys(ROLE_LABELS) as SijakRole[]
).map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

interface AdminUsersTabProps {
  currentUser: SijakUser;
  users: ManagedUser[];
  showMobileForm: boolean;
  onToggleMobileForm: () => void;
  onCloseMobileForm: () => void;
  onUsersChange: (users: ManagedUser[]) => void;
  onBanner: (banner: AdminBannerState) => void;
}

export function AdminUsersTab({
  currentUser,
  users,
  showMobileForm,
  onToggleMobileForm,
  onCloseMobileForm,
  onUsersChange,
  onBanner,
}: AdminUsersTabProps) {
  const [newNip, setNewNip] = useState("");
  const [newNama, setNewNama] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<SijakRole>("petugas_lapangan");
  const [newJabatan, setNewJabatan] = useState("");
  const [newShift, setNewShift] = useState("");
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDeactivateId, setConfirmDeactivateId] = useState<string | null>(
    null
  );

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return users;
    return users.filter(
      (u) =>
        u.nama.toLowerCase().includes(query) ||
        u.nip.toLowerCase().includes(query) ||
        ROLE_LABELS[u.role].toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  function resetForm() {
    setEditingUserId(null);
    setNewNip("");
    setNewNama("");
    setNewEmail("");
    setNewRole("petugas_lapangan");
    setNewJabatan("");
    setNewShift("");
  }

  function handleStartEdit(target: ManagedUser) {
    setEditingUserId(target.id);
    setNewNip(target.nip);
    setNewNama(target.nama);
    setNewEmail(target.email);
    setNewRole(target.role);
    setNewJabatan(target.jabatan);
    setNewShift(target.shift ?? "");
    if (!showMobileForm) onToggleMobileForm();
  }

  function handleAddUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (editingUserId) {
      if (!newNama.trim()) {
        onBanner({
          tone: "error",
          title: "Nama wajib diisi",
          message: "Isi nama lengkap petugas sebelum menyimpan perubahan.",
        });
        return;
      }

      const updated = updateManagedUser(editingUserId, {
        nama: newNama.trim(),
        role: newRole,
        jabatan: newJabatan.trim() || ROLE_LABELS[newRole],
        shift: newShift.trim() || undefined,
      });

      appendStatusLog(
        currentUser.nama,
        currentUser.jabatan,
        "Ubah Akun Petugas",
        `${newNama.trim()} diperbarui menjadi ${ROLE_LABELS[newRole]}.`
      );

      onUsersChange(updated);
      resetForm();
      onCloseMobileForm();
      onBanner({
        tone: "success",
        title: "Data petugas diperbarui",
        message: `Peran & profil ${newNama.trim()} berhasil disimpan.`,
      });
      return;
    }

    if (!newNip.trim() || !newNama.trim() || !newEmail.trim()) {
      onBanner({
        tone: "error",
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
      onBanner({
        tone: "error",
        title: "Akun sudah terdaftar",
        message: dupNip
          ? `NIP ${newNip.trim()} sudah digunakan akun lain.`
          : `Email ${newEmail.trim().toLowerCase()} sudah terdaftar.`,
      });
      return;
    }

    const updated = addManagedUser({
      nip: newNip.trim(),
      nama: newNama.trim(),
      email: newEmail.trim().toLowerCase(),
      role: newRole,
      jabatan: newJabatan.trim() || ROLE_LABELS[newRole],
      shift: newShift.trim() || undefined,
      terminal: "Terminal Pulogadung",
    });

    appendStatusLog(
      currentUser.nama,
      currentUser.jabatan,
      "Tambah Akun Petugas",
      `${newNama.trim()} (${ROLE_LABELS[newRole]}) ditambahkan ke sistem.`
    );

    onUsersChange(updated);
    resetForm();
    onCloseMobileForm();
    onBanner({
      tone: "success",
      title: "Akun petugas berhasil ditambahkan",
      message: `Hak akses ${ROLE_LABELS[newRole]} aktif dan bisa langsung masuk memakai sandi awal: ${DEMO_PASSWORD}.`,
    });
  }

  function handleToggleUser(target: ManagedUser) {
    setConfirmDeactivateId(null);
    const updated = toggleManagedUserStatus(target.id);
    onUsersChange(updated);
    onBanner({
      tone: "success",
      title: target.aktif ? "Akun dinonaktifkan" : "Akun diaktifkan kembali",
      message: `Status akses untuk ${target.nama} (${target.nip}) telah diperbarui.`,
    });
  }

  function handleResetPassword(target: ManagedUser) {
    appendStatusLog(
      currentUser.nama,
      currentUser.jabatan,
      "Reset Sandi Akun",
      `Sandi akun ${target.nama} (${target.nip}) direset ke sandi sementara terminal.`
    );
    onBanner({
      tone: "success",
      title: "Sandi akun direset",
      message: `Sandi untuk ${target.nama} disetel ulang ke sandi sementara (${DEMO_PASSWORD}).`,
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Card
        className={`min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-5 ${
          showMobileForm ? "block" : "hidden lg:block"
        }`}
      >
        <CardHeader className="border-b border-line/70 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <UserPlus className="h-4 w-4 text-umb-navy" />
            {editingUserId ? "Ubah Data Petugas" : "Tambah Akun Petugas"}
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
                disabled={Boolean(editingUserId)}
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
              <Label htmlFor="admin-email" className="text-xs font-semibold">
                Email Dinas
              </Label>
              <Input
                id="admin-email"
                type="email"
                value={newEmail}
                disabled={Boolean(editingUserId)}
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

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="admin-jabatan" className="text-xs font-semibold">
                  Jabatan (Opsional)
                </Label>
                <Input
                  id="admin-jabatan"
                  value={newJabatan}
                  onChange={(e) => setNewJabatan(e.target.value)}
                  placeholder="Checker Lapangan"
                  className="h-11 rounded-xl border-line bg-surface"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-shift" className="text-xs font-semibold">
                  Shift (Opsional)
                </Label>
                <Input
                  id="admin-shift"
                  value={newShift}
                  onChange={(e) => setNewShift(e.target.value)}
                  placeholder="Shift Pagi"
                  className="h-11 rounded-xl border-line bg-surface"
                />
              </div>
            </div>

            <div className="flex gap-2">
              {editingUserId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm();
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
                {editingUserId ? "Simpan Perubahan" : "Simpan Akun Baru"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-2xs lg:col-span-7">
        <CardHeader className="space-y-3 border-b border-line/70 pb-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base font-semibold text-foreground">
              Daftar Akun Petugas ({filteredUsers.length})
            </CardTitle>
            <MobileFormToggleButton
              open={showMobileForm}
              addLabel="+ Tambah Akun"
              onToggle={onToggleMobileForm}
            />
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NIP, atau peran petugas..."
              aria-label="Cari akun petugas"
              className="h-10 rounded-full border-line bg-surface-muted/60 pl-8 text-xs focus-visible:bg-surface"
            />
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-line pt-2">
          {filteredUsers.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Tidak ada akun yang cocok dengan pencarian ini.
            </p>
          ) : (
            filteredUsers.map((u) => {
              const isConfirming = confirmDeactivateId === u.id;
              return (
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
                      {ROLE_LABELS[u.role]} &middot; NIP{" "}
                      <span className="tabular-nums">{u.nip}</span>
                    </p>
                    <p className="hidden text-[11px] text-muted-foreground sm:block">
                      {u.email}
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2">
                      <span className="text-xs font-medium text-destructive">
                        Yakin nonaktifkan?
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => handleToggleUser(u)}
                        className="h-9 rounded-full px-3 text-xs font-semibold"
                      >
                        Ya, Nonaktifkan
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmDeactivateId(null)}
                        className="h-9 rounded-full border-line bg-surface px-3 text-xs font-semibold"
                      >
                        Batal
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleStartEdit(u)}
                        className="h-9 rounded-full border-line bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
                      >
                        <PencilLine className="mr-1 h-3.5 w-3.5 text-umb-navy" />
                        Ubah
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleResetPassword(u)}
                        className="h-9 rounded-full border-line bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
                      >
                        <KeyRound className="mr-1 h-3.5 w-3.5 text-umb-navy" />
                        Reset
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          u.aktif
                            ? setConfirmDeactivateId(u.id)
                            : handleToggleUser(u)
                        }
                        className={`h-9 rounded-full px-3 text-xs font-semibold ${
                          u.aktif
                            ? "border-destructive/30 bg-surface text-destructive hover:bg-destructive/10"
                            : "border-umb-navy/30 bg-surface text-umb-navy hover:bg-accent"
                        }`}
                      >
                        {u.aktif ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
