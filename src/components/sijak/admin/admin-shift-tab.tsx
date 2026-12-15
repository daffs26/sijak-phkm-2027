"use client";

import { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2 } from "lucide-react";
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
  ZONA_LABELS,
  addShiftReplacement,
  appendStatusLog,
  completeShiftReplacement,
} from "@/lib/sijak-store";
import type {
  MasterShelter,
  ShiftPenggantiRecord,
  SijakUser,
} from "@/types/sijak";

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

interface AdminShiftTabProps {
  currentUser: SijakUser;
  shelters: MasterShelter[];
  replacements: ShiftPenggantiRecord[];
  showMobileForm: boolean;
  onToggleMobileForm: () => void;
  onCloseMobileForm: () => void;
  onReplacementsChange: (replacements: ShiftPenggantiRecord[]) => void;
  onBanner: (banner: AdminBannerState) => void;
}

export function AdminShiftTab({
  currentUser,
  shelters,
  replacements,
  showMobileForm,
  onToggleMobileForm,
  onCloseMobileForm,
  onReplacementsChange,
  onBanner,
}: AdminShiftTabProps) {
  const [repShift, setRepShift] = useState("Shift Siang (14.00 - 22.00)");
  const [repAsli, setRepAsli] = useState("");
  const [repAlasan, setRepAlasan] = useState<"Cuti" | "Sakit" | "Libur">(
    "Cuti"
  );
  const [repPengganti, setRepPengganti] = useState("");
  const [repShelter, setRepShelter] = useState("Shelter Timur 1");

  const shelterOptions: DropdownOption[] = useMemo(
    () =>
      shelters.map((s) => ({
        value: s.nama,
        label: s.nama,
        hint: ZONA_LABELS[s.defaultZona],
      })),
    [shelters]
  );

  function handleAddReplacement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!repAsli.trim() || !repPengganti.trim()) {
      onBanner({
        tone: "error",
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
      currentUser.nama,
      currentUser.jabatan,
      "Atur Petugas Pengganti",
      `${repPengganti.trim()} menggantikan ${repAsli.trim()} (${repAlasan}) di ${repShelter}.`
    );

    onReplacementsChange(updated);
    setRepAsli("");
    setRepPengganti("");
    onCloseMobileForm();
    onBanner({
      tone: "success",
      title: "Penugasan pengganti disimpan",
      message: `${repPengganti.trim()} dijadwalkan menjaga ${repShelter} pada ${repShift}.`,
    });
  }

  function handleCompleteReplacement(item: ShiftPenggantiRecord) {
    const updated = completeShiftReplacement(item.id);
    onReplacementsChange(updated);
    onBanner({
      tone: "success",
      title: "Shift pengganti selesai",
      message: `Penugasan ${item.petugasPengganti} di ${item.posShelter} ditandai selesai.`,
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
              <Label htmlFor="rep-pengganti" className="text-xs font-semibold">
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
            Daftar Pengganti Jaga ({replacements.length})
          </CardTitle>
          <MobileFormToggleButton
            open={showMobileForm}
            addLabel="+ Atur Pengganti"
            onToggle={onToggleMobileForm}
          />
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
                  ({item.alasan}) &middot; {item.posShelter}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {item.tanggal} &middot; {item.shift}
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
  );
}
