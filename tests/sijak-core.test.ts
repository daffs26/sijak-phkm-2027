import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  DEMO_PASSWORD,
  ROLE_ALLOWED_ROUTES,
  authenticateUser,
  canAccessRoute,
  clearSession,
  verifyAndChangePassword,
} from "@/lib/session";
import {
  STANDARD_JAKLINGKO_CAPACITY,
  addViolation,
  computeJedaMenit,
  computePunctualityStats,
  deleteViolation,
  getMasterData,
  getPassengerLoadLevel,
  handoverShiftByDanru,
  repairKeberangkatan,
  resetAllSijakData,
  saveKeberangkatan,
  updateManagedUser,
  updateMasterArmada,
  updateViolation,
  validateKeberangkatanInput,
} from "@/lib/sijak-store";
import type { KeberangkatanRecord, MasterTrayek } from "@/types/sijak";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

function installBrowserMocks() {
  const local = createMemoryStorage();
  const session = createMemoryStorage();
  const mockWindow = {
    localStorage: local,
    sessionStorage: session,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  };
  Object.defineProperty(globalThis, "window", {
    value: mockWindow,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "Event", {
    value: class MockEvent {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    },
    configurable: true,
    writable: true,
  });
}

describe("SIJAK Core Business Rules & RBAC", () => {
  beforeEach(() => {
    installBrowserMocks();
    clearSession();
    resetAllSijakData();
  });

  it("blocks duplicate armada departure within 5 minutes and warns when passengers exceed capacity", () => {
    const existing: KeberangkatanRecord[] = [
      {
        id: "dep-1",
        armadaNopol: "B 1420 JKL",
        trayekKode: "JAK-24",
        shelterNama: "Shelter Timur 1",
        zona: "jalur_khusus",
        jamAktual: "08:05",
        waktuServer: "08:05:00 WIB",
        jumlahPenumpang: 8,
        kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
        jedaMenit: 5,
        status: "Dicatat",
        validationFlags: [],
        dicatatOleh: "Budi Santoso",
        shiftLabel: "Shift Pagi",
      },
    ];

    const duplicate = validateKeberangkatanInput(
      {
        armadaNopol: "B 1420 JKL",
        trayekKode: "JAK-24",
        shelterNama: "Shelter Timur 1",
        zona: "jalur_khusus",
        jamAktual: "08:09",
        jumlahPenumpang: "7",
      },
      existing
    );
    assert.equal(duplicate.hasHardBlock, true);
    assert.equal(duplicate.flags.includes("ganda"), true);

    const overCapacity = validateKeberangkatanInput(
      {
        armadaNopol: "B 1420 JKL",
        trayekKode: "JAK-24",
        shelterNama: "Shelter Timur 1",
        zona: "jalur_khusus",
        jamAktual: "08:25",
        jumlahPenumpang: "12",
      },
      existing
    );
    assert.equal(overCapacity.hasHardBlock, false);
    assert.equal(overCapacity.hasSelisihWarning, true);
    assert.equal(overCapacity.flags.includes("selisih"), true);
  });

  it("computes headway and punctuality ignoring unmeasured (null) departures", () => {
    const trayek: MasterTrayek[] = [
      { kode: "JAK-24", rute: "Senen - Pulogadung", targetJedaMenit: 5 },
      { kode: "JAK-33", rute: "Pulogadung - Kota", targetJedaMenit: 6 },
    ];
    const records: KeberangkatanRecord[] = [
      {
        id: "r1",
        armadaNopol: "B 1420 JKL",
        trayekKode: "JAK-24",
        shelterNama: "Shelter Timur 1",
        zona: "jalur_khusus",
        jamAktual: "08:00",
        waktuServer: "08:00:00 WIB",
        jumlahPenumpang: 8,
        kapasitasKursi: 9,
        jedaMenit: null,
        status: "Dicatat",
        validationFlags: [],
        dicatatOleh: "Budi",
        shiftLabel: "Shift Pagi",
      },
      {
        id: "r2",
        armadaNopol: "B 1274 JKL",
        trayekKode: "JAK-24",
        shelterNama: "Shelter Timur 1",
        zona: "jalur_khusus",
        jamAktual: "08:05",
        waktuServer: "08:05:00 WIB",
        jumlahPenumpang: 7,
        kapasitasKursi: 9,
        jedaMenit: 5,
        status: "Dicatat",
        validationFlags: [],
        dicatatOleh: "Budi",
        shiftLabel: "Shift Pagi",
      },
      {
        id: "r3",
        armadaNopol: "B 1104 JKL",
        trayekKode: "JAK-33",
        shelterNama: "Shelter Timur 2",
        zona: "jalur_khusus",
        jamAktual: "08:06",
        waktuServer: "08:06:00 WIB",
        jumlahPenumpang: 9,
        kapasitasKursi: 9,
        jedaMenit: 6,
        status: "Dicatat",
        validationFlags: [],
        dicatatOleh: "Budi",
        shiftLabel: "Shift Pagi",
      },
    ];

    assert.equal(computeJedaMenit("JAK-24", "08:11", records), 6);
    const stats = computePunctualityStats(records, trayek);
    assert.equal(stats.measuredCount, 2);
    assert.equal(stats.onTimeCount, 2);
    assert.equal(stats.onTimePercent, 100);
    assert.equal(stats.avgJedaText, "5,5");
  });

  it("recalculates headway when repairing a record and transitions status on handover", () => {
    const saved = saveKeberangkatan(
      {
        armadaNopol: "B 1274 JKL",
        trayekKode: "JAK-24",
        shelterNama: "Shelter Timur 1",
        zona: "jalur_khusus",
        jamAktual: "08:20",
        jumlahPenumpang: "12",
      },
      "Budi Santoso",
      "Shift Pagi",
      true
    );
    assert.equal(saved.ok, true);
    assert.equal(saved.record?.status, "Cek Ulang");

    const repaired = repairKeberangkatan(
      saved.record!.id,
      8,
      "08:12",
      "Hendra Wijaya",
      "Danru"
    );
    assert.equal(repaired.ok, true);
    const target = repaired.records.find((r) => r.id === saved.record!.id);
    assert.equal(target?.status, "Dicatat");
    assert.equal(target?.jedaMenit, 7);

    const handover = handoverShiftByDanru("Hendra Wijaya", "Danru", "Shift aman");
    assert.equal(handover.count >= 1, true);
    const updatedAfterHandover = handover.records.find(
      (r) => r.id === saved.record!.id
    );
    assert.equal(updatedAfterHandover?.status, "Siap Diperiksa");
  });

  it("enforces RBAC routes and supports per-user password change", () => {
    assert.equal(canAccessRoute("petugas_lapangan", "/admin"), false);
    assert.equal(canAccessRoute("staf_terminal", "/pemeriksaan"), true);
    assert.equal(ROLE_ALLOWED_ROUTES.administrator.includes("/admin"), true);

    const loginOk = authenticateUser("petugas@dishub.jakarta.go.id", DEMO_PASSWORD, false);
    assert.equal(loginOk.ok, true);

    const changed = verifyAndChangePassword("usr-01", DEMO_PASSWORD, "baru2026");
    assert.equal(changed.ok, true);

    const oldPassRejected = authenticateUser("petugas@dishub.jakarta.go.id", DEMO_PASSWORD, false);
    assert.equal(oldPassRejected.ok, false);

    const newPassAccepted = authenticateUser("petugas@dishub.jakarta.go.id", "baru2026", false);
    assert.equal(newPassAccepted.ok, true);
  });

  it("supports master armada, user role, and violation edits/cancellations", () => {
    const masterUpdated = updateMasterArmada("B 1420 JKL", {
      nopol: "B 1420 JKL",
      operator: "Transjakarta Mitra",
      defaultTrayek: "JAK-17",
      kapasitasKursi: 9,
    });
    assert.equal(
      masterUpdated.armada.find((a) => a.nopol === "B 1420 JKL")?.defaultTrayek,
      "JAK-17"
    );
    assert.equal(getMasterData().armada.length >= 1, true);

    const userUpdated = updateManagedUser("usr-01", {
      role: "danru",
      jabatan: "Danru Shift Siang",
    });
    assert.equal(userUpdated.find((u) => u.id === "usr-01")?.role, "danru");

    const vioAdded = addViolation({
      armadaNopol: "B 1420 JKL",
      trayekKode: "JAK-17",
      zona: "jalur_khusus",
      kategori: "Kelengkapan armada kurang",
      uraian: "Lampu sein kiri belakang tidak menyala.",
      penetapanSanksi: false,
      lamaHariSanksi: 0,
      dicatatOleh: "Aceng Suryana",
    });
    const createdId = vioAdded[0].id;
    const vioEdited = updateViolation(createdId, {
      penetapanSanksi: true,
      lamaHariSanksi: 3,
    });
    assert.equal(vioEdited.find((v) => v.id === createdId)?.statusSanksi, "Sanksi Aktif");

    const vioDeleted = deleteViolation(createdId);
    assert.equal(vioDeleted.some((v) => v.id === createdId), false);
  });

  it("classifies Jaklingko passenger density tiers cleanly", () => {
    assert.equal(getPassengerLoadLevel(0).label, "Kosong");
    assert.equal(getPassengerLoadLevel(2).label, "Sepi");
    assert.equal(getPassengerLoadLevel(5).label, "Sedang");
    assert.equal(getPassengerLoadLevel(8).label, "Ramai");
    assert.equal(getPassengerLoadLevel(10).tier, "over");
  });
});
