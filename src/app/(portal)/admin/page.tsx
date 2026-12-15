"use client";

import { useState } from "react";
import { CalendarClock, Database, UserCheck, Users } from "lucide-react";
import { AdminMasterTab } from "@/components/sijak/admin/admin-master-tab";
import { AdminProfileTab } from "@/components/sijak/admin/admin-profile-tab";
import type { AdminBannerState } from "@/components/sijak/admin/admin-shared";
import { AdminShiftTab } from "@/components/sijak/admin/admin-shift-tab";
import { AdminUsersTab } from "@/components/sijak/admin/admin-users-tab";
import { usePortalUser } from "@/components/sijak/app-shell";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import { StatusAlertBanner } from "@/components/sijak/status-alert-banner";
import {
  getManagedUsers,
  getMasterData,
  getShiftReplacements,
  resetAllSijakData,
} from "@/lib/sijak-store";
import type {
  ManagedUser,
  MasterDataState,
  ShiftPenggantiRecord,
  SijakUser,
} from "@/types/sijak";

type AdminTab = "pengguna" | "master" | "shift" | "profil";

function AdminContent({ user }: { user: SijakUser }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("pengguna");
  const [showMobileForm, setShowMobileForm] = useState(false);

  const [users, setUsers] = useState<ManagedUser[]>(() => getManagedUsers());
  const [master, setMaster] = useState<MasterDataState>(() => getMasterData());
  const [replacements, setReplacements] = useState<ShiftPenggantiRecord[]>(() =>
    getShiftReplacements()
  );
  const [banner, setBanner] = useState<AdminBannerState | null>(null);

  const activeUsersCount = users.filter((u) => u.aktif).length;
  const activeReplacementsCount = replacements.filter(
    (r) => r.status === "Aktif"
  ).length;

  const sectionCards: Array<{
    id: AdminTab;
    label: string;
    value: string;
    detail: string;
    icon: typeof Users;
  }> = [
    {
      id: "pengguna",
      label: "Akun Petugas",
      value: String(activeUsersCount),
      detail: `${users.length} akun terdaftar`,
      icon: Users,
    },
    {
      id: "master",
      label: "Bus, Rute & Shelter",
      value: String(master.armada.length),
      detail: `${master.trayek.length} rute · ${master.shelter.length} shelter`,
      icon: Database,
    },
    {
      id: "shift",
      label: "Pengganti Shift",
      value: String(activeReplacementsCount),
      detail: "Aktif hari ini",
      icon: CalendarClock,
    },
    {
      id: "profil",
      label: "Akun & Reset",
      value: "Admin",
      detail: "Data diri & simulasi",
      icon: UserCheck,
    },
  ];

  function handleResetAll() {
    resetAllSijakData();
    setUsers(getManagedUsers());
    setMaster(getMasterData());
    setReplacements(getShiftReplacements());
    setBanner({
      tone: "success",
      title: "Data simulasi dikembalikan ke awal",
      message:
        "Seluruh catatan keberangkatan, pelanggaran, daftar bus, rute, shelter, dan shift kembali ke data awal Terminal Pulogadung.",
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 sm:space-y-5">
      <Reveal variant="drop" delay={0}>
        <div
          role="tablist"
          aria-label="Pilih menu pengaturan terminal"
          className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4"
        >
          {sectionCards.map((card) => {
            const Icon = card.icon;
            const active = activeTab === card.id;
            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(card.id);
                  setShowMobileForm(false);
                  setBanner(null);
                }}
                className={`group flex min-h-[88px] min-w-0 flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] sm:p-4 ${
                  active
                    ? "border-umb-navy bg-umb-navy text-white shadow-[0_10px_24px_-12px_rgba(2,44,104,0.45)]"
                    : "border-line bg-surface text-foreground shadow-2xs hover:border-umb-navy/35 hover:bg-surface-muted/50"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`truncate text-xs font-semibold ${
                      active ? "text-white/85" : "text-muted-foreground"
                    }`}
                  >
                    {card.label}
                  </span>
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-accent text-umb-navy"
                    }`}
                  >
                    <Icon className="size-4" />
                  </span>
                </div>

                <div className="mt-2 min-w-0">
                  <p className="truncate text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">
                    <AnimatedMetricText value={card.value} />
                  </p>
                  <p
                    className={`mt-0.5 truncate text-[11px] font-medium ${
                      active ? "text-white/75" : "text-muted-foreground"
                    }`}
                  >
                    {card.detail}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Reveal>

      {banner && (
        <StatusAlertBanner
          tone={banner.tone}
          title={banner.title}
          message={banner.message}
          className="rounded-2xl"
        />
      )}

      {activeTab === "pengguna" && (
        <AdminUsersTab
          currentUser={user}
          users={users}
          showMobileForm={showMobileForm}
          onToggleMobileForm={() => setShowMobileForm((prev) => !prev)}
          onCloseMobileForm={() => setShowMobileForm(false)}
          onUsersChange={setUsers}
          onBanner={setBanner}
        />
      )}

      {activeTab === "master" && (
        <AdminMasterTab
          master={master}
          showMobileForm={showMobileForm}
          onToggleMobileForm={() => setShowMobileForm((prev) => !prev)}
          onCloseMobileForm={() => setShowMobileForm(false)}
          onMasterChange={setMaster}
          onBanner={setBanner}
        />
      )}

      {activeTab === "shift" && (
        <AdminShiftTab
          currentUser={user}
          shelters={master.shelter}
          replacements={replacements}
          showMobileForm={showMobileForm}
          onToggleMobileForm={() => setShowMobileForm((prev) => !prev)}
          onCloseMobileForm={() => setShowMobileForm(false)}
          onReplacementsChange={setReplacements}
          onBanner={setBanner}
        />
      )}

      {activeTab === "profil" && (
        <AdminProfileTab user={user} onResetAll={handleResetAll} />
      )}
    </div>
  );
}

export default function AdminPage() {
  const user = usePortalUser();
  if (!user) return null;
  return <AdminContent user={user} />;
}
