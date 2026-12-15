"use client";

import { useState } from "react";
import { KeyRound, RotateCcw } from "lucide-react";
import { StatusAlertBanner } from "@/components/sijak/status-alert-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABELS, verifyAndChangePassword } from "@/lib/session";
import type { SijakUser } from "@/types/sijak";

interface AdminProfileTabProps {
  user: SijakUser;
  onResetAll: () => void;
}

export function AdminProfileTab({ user, onResetAll }: AdminProfileTabProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdNotice, setPwdNotice] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  function handlePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = verifyAndChangePassword(user.id, oldPassword, newPassword);
    if (!res.ok) {
      setPwdNotice({ tone: "error", message: res.message });
      return;
    }
    setOldPassword("");
    setNewPassword("");
    setShowPasswordForm(false);
    setPwdNotice({ tone: "success", message: res.message });
  }

  return (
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
            <span className="font-semibold text-foreground">{user.nama}</span>
          </div>
          <div className="flex justify-between gap-4 border-b border-line/60 pb-2.5">
            <span className="text-muted-foreground">NIP</span>
            <span className="font-semibold text-foreground tabular-nums">
              {user.nip}
            </span>
          </div>
          <div className="flex justify-between gap-4 border-b border-line/60 pb-2.5">
            <span className="text-muted-foreground">Email Dinas</span>
            <span className="font-semibold text-foreground">{user.email}</span>
          </div>
          <div className="flex justify-between gap-4 border-b border-line/60 pb-2.5">
            <span className="text-muted-foreground">Peran Sistem</span>
            <Badge className="bg-umb-navy font-semibold text-white">
              {ROLE_LABELS[user.role]}
            </Badge>
          </div>
          <div className="flex justify-between gap-4 border-b border-line/60 pb-2.5">
            <span className="text-muted-foreground">Unit Kerja</span>
            <span className="font-semibold text-foreground">
              {user.terminal}
            </span>
          </div>

          {pwdNotice && (
            <StatusAlertBanner
              tone={pwdNotice.tone}
              message={pwdNotice.message}
              className="mt-2"
            />
          )}

          {!showPasswordForm ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowPasswordForm(true);
                setPwdNotice(null);
              }}
              className="mt-1 h-10 rounded-full border-line px-4 text-xs font-semibold"
            >
              <KeyRound className="mr-1.5 h-3.5 w-3.5 text-umb-navy" />
              Ubah Kata Sandi
            </Button>
          ) : (
            <form
              onSubmit={handlePasswordSubmit}
              className="space-y-3 rounded-2xl border border-line bg-background/70 p-3.5"
            >
              <div className="space-y-1">
                <Label htmlFor="old-pwd" className="text-xs font-semibold">
                  Sandi Lama
                </Label>
                <Input
                  id="old-pwd"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="h-10 rounded-xl border-line bg-surface"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="new-pwd" className="text-xs font-semibold">
                  Sandi Baru (min. 6 karakter)
                </Label>
                <Input
                  id="new-pwd"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-10 rounded-xl border-line bg-surface"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowPasswordForm(false)}
                  className="h-9 flex-1 rounded-full border-line text-xs font-semibold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="h-9 flex-1 rounded-full bg-umb-navy text-xs font-semibold text-white hover:bg-umb-navy-hover"
                >
                  Simpan Sandi
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0 rounded-2xl border-line bg-surface shadow-none lg:col-span-6">
        <CardHeader className="border-b border-line/70 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <RotateCcw className="h-4 w-4 text-umb-navy" />
            Atur Ulang Data Simulasi
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Kembalikan seluruh data contoh di browser ini ke kondisi awal.
          </p>

          {!confirmReset ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmReset(true)}
              className="h-11 rounded-full border-destructive/40 bg-surface px-5 text-sm font-semibold text-destructive hover:bg-destructive/10"
            >
              <RotateCcw className="mr-1.5 h-4 w-4" />
              Atur Ulang ke Data Awal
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
                  onClick={() => {
                    setConfirmReset(false);
                    onResetAll();
                  }}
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
  );
}
