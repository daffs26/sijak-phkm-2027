import { DEMO_ACCOUNTS } from "@/lib/session";
import type {
  KeberangkatanInput,
  KeberangkatanRecord,
  KeberangkatanValidation,
  ManagedUser,
  MasterArmada,
  MasterDataState,
  MasterShelter,
  MasterTrayek,
  PelanggaranRecord,
  ShiftPenggantiRecord,
  StatusLogEntry,
  UptajSubmission,
  ValidationFlag,
  ZonaJalur,
} from "@/types/sijak";

const DEPARTURES_KEY = "sijak_departures_v2";
const LOGS_KEY = "sijak_status_logs_v1";
const UPTAJ_KEY = "sijak_uptaj_submissions_v1";
const VIOLATIONS_KEY = "sijak_violations_v1";
const USERS_KEY = "sijak_managed_users_v1";
const MASTER_KEY = "sijak_master_data_v1";
const REPLACEMENTS_KEY = "sijak_shift_replacements_v1";

export const STANDARD_JAKLINGKO_CAPACITY = 9;

export const ZONA_LABELS: Record<ZonaJalur, string> = {
  jalur_khusus: "Jalur Khusus Terminal",
  jalur_umum: "Jalur Umum",
};

export const MASTER_TRAYEK: MasterTrayek[] = [
  { kode: "JAK-17", rute: "Terminal Senen - Terminal Pulogadung", targetJedaMenit: 5 },
  {
    kode: "JAK-24",
    rute: "Terminal Senen - Terminal Pulogadung via Kelapa Gading",
    targetJedaMenit: 5,
  },
  { kode: "JAK-33", rute: "Terminal Pulogadung - Kota via JIExpo", targetJedaMenit: 5 },
  { kode: "JAK-41", rute: "Kampung Melayu - Terminal Pulogadung", targetJedaMenit: 5 },
  {
    kode: "JAK-61",
    rute: "Terminal Pulogadung - Cempaka Putih via Kelapa Gading",
    targetJedaMenit: 5,
  },
  { kode: "JAK-99", rute: "Terminal Pulogadung - Lampiri", targetJedaMenit: 5 },
  { kode: "JAK-112", rute: "Terminal Tanah Merah - Pulogadung", targetJedaMenit: 5 },
];

export const MASTER_ARMADA: MasterArmada[] = [
  {
    nopol: "B 1420 JKL",
    operator: "KWK Jaklingko",
    defaultTrayek: "JAK-24",
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
  },
  {
    nopol: "B 1892 JKL",
    operator: "KWK Jaklingko",
    defaultTrayek: "JAK-41",
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
  },
  {
    nopol: "B 1104 JKL",
    operator: "Mikrolet Mitra",
    defaultTrayek: "JAK-33",
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
  },
  {
    nopol: "B 1655 JKL",
    operator: "Transjakarta Mitra",
    defaultTrayek: "JAK-17",
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
  },
  {
    nopol: "B 1938 JKL",
    operator: "KWK Jaklingko",
    defaultTrayek: "JAK-61",
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
  },
  {
    nopol: "B 1548 JKL",
    operator: "KWK Jaklingko",
    defaultTrayek: "JAK-99",
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
  },
  {
    nopol: "B 1781 JKL",
    operator: "Mikrolet Mitra",
    defaultTrayek: "JAK-112",
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
  },
  {
    nopol: "B 1274 JKL",
    operator: "Mikrolet Mitra",
    defaultTrayek: "JAK-24",
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
  },
];

export const MASTER_SHELTER: MasterShelter[] = [
  { nama: "Shelter Timur 1", defaultZona: "jalur_khusus" },
  { nama: "Shelter Timur 2", defaultZona: "jalur_khusus" },
  { nama: "Shelter Utama", defaultZona: "jalur_khusus" },
  { nama: "Shelter Barat 1", defaultZona: "jalur_umum" },
  { nama: "Shelter Barat 2", defaultZona: "jalur_umum" },
];

const SEED_DEPARTURES: KeberangkatanRecord[] = [
  {
    id: "dep-seed-6",
    armadaNopol: "B 1548 JKL",
    trayekKode: "JAK-99",
    shelterNama: "Shelter Timur 1",
    zona: "jalur_khusus",
    jamAktual: "08:32",
    waktuServer: "08:32:14 WIB",
    jumlahPenumpang: 8,
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
    jedaMenit: 5,
    status: "Siap Diperiksa",
    validationFlags: [],
    dicatatOleh: "Budi Santoso",
    shiftLabel: "Shift Pagi",
  },
  {
    id: "dep-seed-5",
    armadaNopol: "B 1781 JKL",
    trayekKode: "JAK-112",
    shelterNama: "Shelter Barat 1",
    zona: "jalur_umum",
    jamAktual: "08:27",
    waktuServer: "08:27:05 WIB",
    jumlahPenumpang: 7,
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
    jedaMenit: 6,
    status: "Siap Diperiksa",
    validationFlags: [],
    dicatatOleh: "Budi Santoso",
    shiftLabel: "Shift Pagi",
  },
  {
    id: "dep-seed-4",
    armadaNopol: "B 1655 JKL",
    trayekKode: "JAK-17",
    shelterNama: "Shelter Utama",
    zona: "jalur_khusus",
    jamAktual: "08:21",
    waktuServer: "08:21:09 WIB",
    jumlahPenumpang: 9,
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
    jedaMenit: 5,
    status: "Dicatat",
    validationFlags: [],
    dicatatOleh: "Budi Santoso",
    shiftLabel: "Shift Pagi",
  },
  {
    id: "dep-seed-3",
    armadaNopol: "B 1104 JKL",
    trayekKode: "JAK-33",
    shelterNama: "Shelter Timur 2",
    zona: "jalur_khusus",
    jamAktual: "08:16",
    waktuServer: "08:16:34 WIB",
    jumlahPenumpang: 8,
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
    jedaMenit: 5,
    status: "Diperiksa",
    validationFlags: [],
    dicatatOleh: "Budi Santoso",
    shiftLabel: "Shift Pagi",
  },
  {
    id: "dep-seed-2",
    armadaNopol: "B 1892 JKL",
    trayekKode: "JAK-41",
    shelterNama: "Shelter Barat 2",
    zona: "jalur_umum",
    jamAktual: "08:11",
    waktuServer: "08:11:18 WIB",
    jumlahPenumpang: 12,
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
    jedaMenit: 6,
    status: "Cek Ulang",
    validationFlags: ["selisih"],
    catatanValidasi: "Penumpang melebihi batas wajar 7-9 kursi per unit.",
    dicatatOleh: "Budi Santoso",
    shiftLabel: "Shift Pagi",
  },
  {
    id: "dep-seed-1",
    armadaNopol: "B 1420 JKL",
    trayekKode: "JAK-24",
    shelterNama: "Shelter Timur 1",
    zona: "jalur_khusus",
    jamAktual: "08:05",
    waktuServer: "08:05:42 WIB",
    jumlahPenumpang: 7,
    kapasitasKursi: STANDARD_JAKLINGKO_CAPACITY,
    jedaMenit: 5,
    status: "Terkirim",
    validationFlags: [],
    dicatatOleh: "Budi Santoso",
    shiftLabel: "Shift Pagi",
  },
];

const SEED_LOGS: StatusLogEntry[] = [
  {
    id: "log-3",
    waktu: "08:35 WIB",
    pelaku: "Hendra Wijaya",
    peran: "Danru",
    aksi: "Serah Terima Shift",
    detail: "2 catatan regu pagi diteruskan ke Staf Terminal (Siap Diperiksa).",
  },
  {
    id: "log-2",
    waktu: "08:20 WIB",
    pelaku: "Restu Amalia",
    peran: "Staf Terminal",
    aksi: "Pemeriksaan Selesai",
    detail: "B 1104 JKL (JAK-33) lolos verifikasi dan berstatus Diperiksa.",
  },
  {
    id: "log-1",
    waktu: "08:10 WIB",
    pelaku: "Restu Amalia",
    peran: "Staf Terminal",
    aksi: "Kirim ke UPTAJ",
    detail: "Rekap awal pagi (1 armada, 7 penumpang) terkirim ke Dishub & UPTAJ.",
  },
];

const SEED_UPTAJ: UptajSubmission[] = [
  {
    id: "uptaj-1",
    tanggal: "Hari ini",
    waktuKirim: "08:10 WIB",
    pengirim: "Restu Amalia",
    jumlahArmada: 1,
    totalPenumpang: 7,
    catatan: "Kiriman rekap sesi awal pagi format UPTAJ.",
  },
];

const SEED_VIOLATIONS: PelanggaranRecord[] = [
  {
    id: "vio-2",
    waktuCatat: "08:25 WIB",
    armadaNopol: "B 1104 JKL",
    trayekKode: "JAK-33",
    zona: "jalur_khusus",
    kategori: "Menunda keberangkatan (> 5 menit)",
    kodeSigap: "SGP-2026-041",
    uraian: "Armada menunggu di luar antrean jalur khusus selama 12 menit.",
    penetapanSanksi: true,
    lamaHariSanksi: 2,
    statusSanksi: "Sanksi Aktif",
    dicatatOleh: "Aceng Suryana",
  },
  {
    id: "vio-1",
    waktuCatat: "07:40 WIB",
    armadaNopol: "B 1892 JKL",
    trayekKode: "JAK-41",
    zona: "jalur_umum",
    kategori: "Menyimpang jalur umum atau khusus",
    kodeSigap: "SGP-2026-039",
    uraian: "Menurunkan penumpang di jalur umum bukan di kantong shelter.",
    penetapanSanksi: false,
    lamaHariSanksi: 0,
    statusSanksi: "Temuan Rekap",
    dicatatOleh: "Aceng Suryana",
  },
];

const SEED_USERS: ManagedUser[] = DEMO_ACCOUNTS.map((acc) => ({
  ...acc,
  aktif: true,
}));

const SEED_REPLACEMENTS: ShiftPenggantiRecord[] = [
  {
    id: "rep-1",
    tanggal: "Hari ini",
    shift: "Shift Siang (14.00 - 22.00)",
    petugasAsli: "Rizky Pratama",
    alasan: "Cuti",
    petugasPengganti: "Budi Santoso",
    posShelter: "Shelter Timur 2",
    status: "Aktif",
  },
];

const memoryCache = new Map<string, unknown>();
let storeListenerBound = false;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function ensureStoreSync(): void {
  if (!isBrowser() || storeListenerBound) return;
  storeListenerBound = true;
  window.addEventListener("storage", (event) => {
    if (event.key === null) {
      memoryCache.clear();
    } else {
      memoryCache.delete(event.key);
    }
  });
}

function nowTimeWib(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")} WIB`;
}

function readStorage<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  ensureStoreSync();
  if (memoryCache.has(key)) {
    return memoryCache.get(key) as T;
  }
  const raw = window.localStorage.getItem(key);
  if (!raw) {
    window.localStorage.setItem(key, JSON.stringify(fallback));
    memoryCache.set(key, fallback);
    return fallback;
  }
  try {
    const parsed = JSON.parse(raw) as T;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    window.localStorage.setItem(key, JSON.stringify(fallback));
    memoryCache.set(key, fallback);
    return fallback;
  }
}

function writeStorage<T>(key: string, data: T): void {
  memoryCache.set(key, data);
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event("sijak-store-change"));
}

export function subscribeSijakStore(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = () => callback();
  window.addEventListener("sijak-store-change", handleStorage);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener("sijak-store-change", handleStorage);
    window.removeEventListener("storage", handleStorage);
  };
}

export function timeStringToMinutes(timeStr: string): number | null {
  const parts = timeStr.split(":");
  if (parts.length !== 2) return null;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

export function getMasterData(): MasterDataState {
  return readStorage<MasterDataState>(MASTER_KEY, {
    trayek: MASTER_TRAYEK,
    armada: MASTER_ARMADA,
    shelter: MASTER_SHELTER,
  });
}

export function addMasterArmada(item: MasterArmada): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    armada: [item, ...current.armada],
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function addMasterShelter(item: MasterShelter): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    shelter: [item, ...current.shelter],
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function addMasterTrayek(item: MasterTrayek): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    trayek: [item, ...current.trayek],
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function getStatusLogs(): StatusLogEntry[] {
  return readStorage<StatusLogEntry[]>(LOGS_KEY, SEED_LOGS);
}

export function appendStatusLog(
  pelaku: string,
  peran: string,
  aksi: string,
  detail: string
): StatusLogEntry[] {
  const logs = getStatusLogs();
  const entry: StatusLogEntry = {
    id: `log-${Date.now()}`,
    waktu: nowTimeWib(),
    pelaku,
    peran,
    aksi,
    detail,
  };
  const updated = [entry, ...logs].slice(0, 30);
  writeStorage(LOGS_KEY, updated);
  return updated;
}

export function getUptajSubmissions(): UptajSubmission[] {
  return readStorage<UptajSubmission[]>(UPTAJ_KEY, SEED_UPTAJ);
}

export function getDepartures(): KeberangkatanRecord[] {
  return readStorage<KeberangkatanRecord[]>(DEPARTURES_KEY, SEED_DEPARTURES);
}

export function computeJedaMenit(
  trayekKode: string,
  jamAktual: string,
  records: KeberangkatanRecord[]
): number | null {
  if (!trayekKode || !jamAktual) return null;
  const targetMinutes = timeStringToMinutes(jamAktual);
  if (targetMinutes === null) return null;

  const sameTrayek = records.filter((r) => r.trayekKode === trayekKode);
  if (sameTrayek.length === 0) return null;

  let closestDiff: number | null = null;
  for (const rec of sameTrayek) {
    const recMinutes = timeStringToMinutes(rec.jamAktual);
    if (recMinutes === null) continue;
    const diff = targetMinutes - recMinutes;
    if (diff >= 0 && (closestDiff === null || diff < closestDiff)) {
      closestDiff = diff;
    }
  }
  return closestDiff;
}

export function validateKeberangkatanInput(
  input: KeberangkatanInput,
  existingRecords: KeberangkatanRecord[],
  excludeId?: string
): KeberangkatanValidation {
  const fieldErrors: Partial<Record<keyof KeberangkatanInput, string>> = {};
  const flags: ValidationFlag[] = [];

  if (!input.trayekKode) {
    fieldErrors.trayekKode = "Pilih kode rute terlebih dahulu.";
  }
  if (!input.armadaNopol) {
    fieldErrors.armadaNopol = "Pilih nopol armada yang berangkat.";
  }
  if (!input.shelterNama) {
    fieldErrors.shelterNama = "Pilih shelter asal keberangkatan.";
  }
  if (!input.zona) {
    fieldErrors.zona = "Pilih zona jalur terminal.";
  }

  const inputMinutes = timeStringToMinutes(input.jamAktual);
  if (!input.jamAktual || inputMinutes === null) {
    fieldErrors.jamAktual = "Isi jam aktual dengan format yang benar.";
  }

  const paxTrimmed = input.jumlahPenumpang.trim();
  const paxNum = paxTrimmed === "" ? NaN : Number(paxTrimmed);
  if (
    paxTrimmed === "" ||
    Number.isNaN(paxNum) ||
    !Number.isInteger(paxNum) ||
    paxNum < 0
  ) {
    fieldErrors.jumlahPenumpang = "Isi jumlah penumpang (angka bulat >= 0).";
  }

  const hasEmpty = Object.keys(fieldErrors).length > 0;
  if (hasEmpty) {
    flags.push("kosong");
  }

  // Deteksi catatan ganda untuk armada yang sama dalam rentang <= 5 menit
  let hasDuplicate = false;
  if (input.armadaNopol && inputMinutes !== null) {
    const dup = existingRecords.find((rec) => {
      if (excludeId && rec.id === excludeId) return false;
      if (rec.armadaNopol !== input.armadaNopol) return false;
      const recMinutes = timeStringToMinutes(rec.jamAktual);
      if (recMinutes === null) return false;
      return Math.abs(recMinutes - inputMinutes) <= 5;
    });

    if (dup) {
      hasDuplicate = true;
      flags.push("ganda");
      fieldErrors.armadaNopol = `Armada ${input.armadaNopol} baru saja dicatat pukul ${dup.jamAktual}.`;
      if (!fieldErrors.jamAktual) {
        fieldErrors.jamAktual = "Jarak waktu dengan catatan sebelumnya <= 5 menit.";
      }
    }
  }

  // Batas kapasitas nyaman harian Jaklingko: 7-9 kursi per unit
  let hasSelisih = false;
  if (!Number.isNaN(paxNum) && paxNum >= 0) {
    if (paxNum > STANDARD_JAKLINGKO_CAPACITY) {
      hasSelisih = true;
      flags.push("selisih");
      if (!fieldErrors.jumlahPenumpang) {
        fieldErrors.jumlahPenumpang =
          "Penumpang melebihi kapasitas wajar Jaklingko (7-9 kursi per unit).";
      }
    } else if (paxNum === 0) {
      hasSelisih = true;
      flags.push("selisih");
      if (!fieldErrors.jumlahPenumpang) {
        fieldErrors.jumlahPenumpang =
          "Jumlah penumpang 0. Pastikan armada memang berangkat kosong.";
      }
    }
  }

  const hasHardBlock = hasEmpty || hasDuplicate;
  let summaryMessage: string | undefined;

  if (hasEmpty) {
    summaryMessage = "Lengkapi kolom bertanda merah sebelum menyimpan.";
  } else if (hasDuplicate) {
    summaryMessage =
      "Terdeteksi catatan ganda untuk armada yang sama dalam 5 menit terakhir.";
  } else if (hasSelisih) {
    summaryMessage =
      "Jumlah penumpang terindikasi selisih. Perbaiki angka atau simpan dengan penanda Cek Ulang.";
  }

  return {
    valid: !hasHardBlock && !hasSelisih,
    hasHardBlock,
    hasSelisihWarning: hasSelisih,
    flags,
    fieldErrors,
    summaryMessage,
  };
}

export function saveKeberangkatan(
  input: KeberangkatanInput,
  petugasNama: string,
  shiftLabel: string,
  allowSelisihFlag: boolean
): {
  ok: boolean;
  record?: KeberangkatanRecord;
  records: KeberangkatanRecord[];
  validation: KeberangkatanValidation;
} {
  const existing = getDepartures();
  const validation = validateKeberangkatanInput(input, existing);

  if (
    validation.hasHardBlock ||
    (validation.hasSelisihWarning && !allowSelisihFlag)
  ) {
    return { ok: false, records: existing, validation };
  }

  const master = getMasterData();
  const armadaMeta = master.armada.find((a) => a.nopol === input.armadaNopol);
  const now = new Date();
  const waktuServer = `${now.toTimeString().slice(0, 8)} WIB`;
  const jedaMenit = computeJedaMenit(
    input.trayekKode,
    input.jamAktual,
    existing
  );
  const jumlahPenumpang = Number(input.jumlahPenumpang.trim());

  const newRecord: KeberangkatanRecord = {
    id: `dep-${Date.now()}`,
    armadaNopol: input.armadaNopol,
    trayekKode: input.trayekKode,
    shelterNama: input.shelterNama,
    zona: input.zona as ZonaJalur,
    jamAktual: input.jamAktual,
    waktuServer,
    jumlahPenumpang,
    kapasitasKursi: armadaMeta?.kapasitasKursi ?? STANDARD_JAKLINGKO_CAPACITY,
    jedaMenit,
    status: validation.hasSelisihWarning ? "Cek Ulang" : "Dicatat",
    validationFlags: validation.flags,
    catatanValidasi: validation.hasSelisihWarning
      ? validation.fieldErrors.jumlahPenumpang
      : undefined,
    dicatatOleh: petugasNama,
    shiftLabel: shiftLabel || "Shift Pagi",
  };

  const updated = [newRecord, ...existing];
  writeStorage(DEPARTURES_KEY, updated);
  return { ok: true, record: newRecord, records: updated, validation };
}

export function repairKeberangkatan(
  id: string,
  jumlahPenumpang: number,
  jamAktual: string,
  actorName: string,
  actorRoleLabel: string
): { ok: boolean; records: KeberangkatanRecord[]; message?: string } {
  const existing = getDepartures();
  const target = existing.find((r) => r.id === id);
  if (!target) {
    return { ok: false, records: existing, message: "Catatan tidak ditemukan." };
  }

  if (
    !Number.isInteger(jumlahPenumpang) ||
    jumlahPenumpang < 1 ||
    jumlahPenumpang > STANDARD_JAKLINGKO_CAPACITY
  ) {
    return {
      ok: false,
      records: existing,
      message: `Isi jumlah penumpang antara 1 sampai ${STANDARD_JAKLINGKO_CAPACITY} orang agar bersih dari selisih.`,
    };
  }

  const updated = existing.map((rec) =>
    rec.id === id
      ? {
          ...rec,
          jumlahPenumpang,
          jamAktual,
          status: "Dicatat" as const,
          validationFlags: [],
          catatanValidasi: undefined,
        }
      : rec
  );

  writeStorage(DEPARTURES_KEY, updated);
  appendStatusLog(
    actorName,
    actorRoleLabel,
    "Perbaikan Data",
    `${target.armadaNopol} (${target.trayekKode}) diperbarui menjadi ${jumlahPenumpang} penumpang pukul ${jamAktual}.`
  );
  return { ok: true, records: updated };
}

export function handoverShiftByDanru(
  actorName: string,
  actorRoleLabel: string,
  catatan: string
): { count: number; records: KeberangkatanRecord[] } {
  const existing = getDepartures();
  let count = 0;

  const updated = existing.map((rec) => {
    if (rec.status === "Dicatat") {
      count += 1;
      return { ...rec, status: "Siap Diperiksa" as const };
    }
    return rec;
  });

  if (count > 0) {
    writeStorage(DEPARTURES_KEY, updated);
    appendStatusLog(
      actorName,
      actorRoleLabel,
      "Serah Terima Shift",
      `${count} catatan bersih ditandai Siap Diperiksa Staf.${catatan ? ` Catatan: ${catatan}` : ""}`
    );
  }

  return { count, records: updated };
}

export function reviewDepartureByStaf(
  id: string,
  decision: "Diperiksa" | "Cek Ulang",
  actorName: string,
  actorRoleLabel: string,
  note?: string
): { records: KeberangkatanRecord[]; logs: StatusLogEntry[] } {
  const existing = getDepartures();
  const target = existing.find((r) => r.id === id);

  const updated = existing.map((rec) => {
    if (rec.id !== id) return rec;
    if (decision === "Diperiksa") {
      return {
        ...rec,
        status: "Diperiksa" as const,
        validationFlags: [],
        catatanValidasi: undefined,
      };
    }
    return {
      ...rec,
      status: "Cek Ulang" as const,
      catatanValidasi:
        note?.trim() || "Dikembalikan Staf: lengkapi jumlah penumpang atau jam.",
    };
  });

  writeStorage(DEPARTURES_KEY, updated);
  const logs = appendStatusLog(
    actorName,
    actorRoleLabel,
    decision === "Diperiksa" ? "Ubah Status: Diperiksa" : "Notif Belum Lengkap",
    target
      ? `${target.armadaNopol} (${target.trayekKode}) ${
          decision === "Diperiksa"
            ? "dinyatakan lengkap dan siap kirim UPTAJ."
            : `dikembalikan ke lapangan. ${note?.trim() || ""}`
        }`
      : "Status catatan diperbarui."
  );

  return { records: updated, logs };
}

export function sendVerifiedToUptaj(
  actorName: string,
  actorRoleLabel: string,
  catatan: string
): {
  sentCount: number;
  records: KeberangkatanRecord[];
  submissions: UptajSubmission[];
  logs: StatusLogEntry[];
} {
  const existing = getDepartures();
  const ready = existing.filter((r) => r.status === "Diperiksa");
  if (ready.length === 0) {
    return {
      sentCount: 0,
      records: existing,
      submissions: getUptajSubmissions(),
      logs: getStatusLogs(),
    };
  }

  const totalPenumpang = ready.reduce((sum, r) => sum + r.jumlahPenumpang, 0);
  const updated = existing.map((rec) =>
    rec.status === "Diperiksa" ? { ...rec, status: "Terkirim" as const } : rec
  );
  writeStorage(DEPARTURES_KEY, updated);

  const prevSubs = getUptajSubmissions();
  const tanggal = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const newSub: UptajSubmission = {
    id: `uptaj-${Date.now()}`,
    tanggal,
    waktuKirim: nowTimeWib(),
    pengirim: actorName,
    jumlahArmada: ready.length,
    totalPenumpang,
    catatan: catatan.trim() || "Rekap keberangkatan harian format UPTAJ.",
  };

  const submissions = [newSub, ...prevSubs];
  writeStorage(UPTAJ_KEY, submissions);

  const logs = appendStatusLog(
    actorName,
    actorRoleLabel,
    "Kirim ke Dishub & UPTAJ",
    `${ready.length} armada (${totalPenumpang} penumpang) berubah status menjadi Terkirim.`
  );

  return { sentCount: ready.length, records: updated, submissions, logs };
}

export function getViolations(): PelanggaranRecord[] {
  return readStorage<PelanggaranRecord[]>(VIOLATIONS_KEY, SEED_VIOLATIONS);
}

export function addViolation(
  payload: Omit<PelanggaranRecord, "id" | "waktuCatat" | "statusSanksi">
): PelanggaranRecord[] {
  const existing = getViolations();
  const next: PelanggaranRecord = {
    ...payload,
    id: `vio-${Date.now()}`,
    waktuCatat: nowTimeWib(),
    statusSanksi: payload.penetapanSanksi ? "Sanksi Aktif" : "Temuan Rekap",
  };
  const updated = [next, ...existing];
  writeStorage(VIOLATIONS_KEY, updated);
  return updated;
}

export function completeViolationSanction(id: string): PelanggaranRecord[] {
  const existing = getViolations();
  const updated = existing.map((v) =>
    v.id === id ? { ...v, statusSanksi: "Sanksi Selesai" as const } : v
  );
  writeStorage(VIOLATIONS_KEY, updated);
  return updated;
}

export function getManagedUsers(): ManagedUser[] {
  return readStorage<ManagedUser[]>(USERS_KEY, SEED_USERS);
}

export function addManagedUser(
  user: Omit<ManagedUser, "id" | "aktif">
): ManagedUser[] {
  const existing = getManagedUsers();
  const next: ManagedUser = {
    ...user,
    id: `usr-${Date.now()}`,
    aktif: true,
  };
  const updated = [next, ...existing];
  writeStorage(USERS_KEY, updated);
  return updated;
}

export function toggleManagedUserStatus(id: string): ManagedUser[] {
  const existing = getManagedUsers();
  const updated = existing.map((u) =>
    u.id === id ? { ...u, aktif: !u.aktif } : u
  );
  writeStorage(USERS_KEY, updated);
  return updated;
}

export function getShiftReplacements(): ShiftPenggantiRecord[] {
  return readStorage<ShiftPenggantiRecord[]>(
    REPLACEMENTS_KEY,
    SEED_REPLACEMENTS
  );
}

export function addShiftReplacement(
  payload: Omit<ShiftPenggantiRecord, "id" | "status">
): ShiftPenggantiRecord[] {
  const existing = getShiftReplacements();
  const next: ShiftPenggantiRecord = {
    ...payload,
    id: `rep-${Date.now()}`,
    status: "Aktif",
  };
  const updated = [next, ...existing];
  writeStorage(REPLACEMENTS_KEY, updated);
  return updated;
}

export function completeShiftReplacement(id: string): ShiftPenggantiRecord[] {
  const existing = getShiftReplacements();
  const updated = existing.map((r) =>
    r.id === id ? { ...r, status: "Selesai" as const } : r
  );
  writeStorage(REPLACEMENTS_KEY, updated);
  return updated;
}

export function resetAllSijakData(): void {
  const initialMaster: MasterDataState = {
    trayek: MASTER_TRAYEK,
    armada: MASTER_ARMADA,
    shelter: MASTER_SHELTER,
  };
  writeStorage(DEPARTURES_KEY, SEED_DEPARTURES);
  writeStorage(LOGS_KEY, SEED_LOGS);
  writeStorage(UPTAJ_KEY, SEED_UPTAJ);
  writeStorage(VIOLATIONS_KEY, SEED_VIOLATIONS);
  writeStorage(USERS_KEY, SEED_USERS);
  writeStorage(MASTER_KEY, initialMaster);
  writeStorage(REPLACEMENTS_KEY, SEED_REPLACEMENTS);
}
