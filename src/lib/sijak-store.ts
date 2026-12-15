import {
  MASTER_ARMADA,
  MASTER_SHELTER,
  MASTER_TRAYEK,
  SEED_DEPARTURES,
  SEED_LOGS,
  SEED_REPLACEMENTS,
  SEED_UPTAJ,
  SEED_USERS,
  SEED_VIOLATIONS,
  STANDARD_JAKLINGKO_CAPACITY,
  ZONA_LABELS,
} from "@/lib/sijak-seed";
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

export {
  MASTER_ARMADA,
  MASTER_SHELTER,
  MASTER_TRAYEK,
  STANDARD_JAKLINGKO_CAPACITY,
  ZONA_LABELS,
};

const DEPARTURES_KEY = "sijak_departures_v2";
const LOGS_KEY = "sijak_status_logs_v1";
const UPTAJ_KEY = "sijak_uptaj_submissions_v1";
const VIOLATIONS_KEY = "sijak_violations_v1";
const USERS_KEY = "sijak_managed_users_v1";
const MASTER_KEY = "sijak_master_data_v1";
const REPLACEMENTS_KEY = "sijak_shift_replacements_v1";
const STORE_CHANGE_EVENT = "sijak-store-change";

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
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm} WIB`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatTanggalId(isoDate?: string): string {
  if (!isoDate) return "Hari ini";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export type PassengerLoadTier = "empty" | "low" | "medium" | "high" | "over";

export function getPassengerLoadLevel(
  pax: number,
  capacity = STANDARD_JAKLINGKO_CAPACITY
): { tier: PassengerLoadTier; label: string } {
  if (pax <= 0) return { tier: "empty", label: "Kosong" };
  if (pax <= 3) return { tier: "low", label: "Sepi" };
  if (pax <= 6) return { tier: "medium", label: "Sedang" };
  if (pax <= capacity) return { tier: "high", label: "Ramai" };
  return { tier: "over", label: `Melebihi ${capacity} kursi` };
}

export function computePunctualityStats(
  departures: KeberangkatanRecord[],
  trayekList: MasterTrayek[]
): {
  measuredCount: number;
  onTimeCount: number;
  onTimePercent: number;
  avgJedaNumber: number | null;
  avgJedaText: string;
} {
  const targetByTrayek = new Map<string, number>(
    trayekList.map((t) => [t.kode, t.targetJedaMenit])
  );
  const withJeda = departures.filter((d) => d.jedaMenit !== null);
  const onTimeCount = withJeda.filter(
    (d) => (d.jedaMenit ?? 99) <= (targetByTrayek.get(d.trayekKode) ?? 5)
  ).length;
  const onTimePercent =
    withJeda.length > 0 ? Math.round((onTimeCount / withJeda.length) * 100) : 100;
  const avgJedaNumber =
    withJeda.length > 0
      ? withJeda.reduce((sum, d) => sum + (d.jedaMenit ?? 0), 0) / withJeda.length
      : null;
  const avgJedaText =
    avgJedaNumber !== null ? avgJedaNumber.toFixed(1).replace(".", ",") : "-";

  return {
    measuredCount: withJeda.length,
    onTimeCount,
    onTimePercent,
    avgJedaNumber,
    avgJedaText,
  };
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
  window.dispatchEvent(new Event(STORE_CHANGE_EVENT));
}

function prependRecord<T>(
  key: string,
  fallback: T[],
  item: T,
  limit?: number
): T[] {
  const list = [item, ...readStorage<T[]>(key, fallback)];
  const updated = typeof limit === "number" ? list.slice(0, limit) : list;
  writeStorage(key, updated);
  return updated;
}

function mapRecordById<T extends { id: string }>(
  key: string,
  fallback: T[],
  id: string,
  updater: (item: T) => T
): T[] {
  const existing = readStorage<T[]>(key, fallback);
  const updated = existing.map((item) => (item.id === id ? updater(item) : item));
  writeStorage(key, updated);
  return updated;
}

function updateMasterField<K extends keyof MasterDataState>(
  field: K,
  item: MasterDataState[K][number]
): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    [field]: [item, ...current[field]],
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function subscribeSijakStore(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const onStoreUpdate = () => callback();
  window.addEventListener(STORE_CHANGE_EVENT, onStoreUpdate);
  window.addEventListener("storage", onStoreUpdate);
  return () => {
    window.removeEventListener(STORE_CHANGE_EVENT, onStoreUpdate);
    window.removeEventListener("storage", onStoreUpdate);
  };
}

export function timeStringToMinutes(timeStr: string): number | null {
  const parts = timeStr.split(":");
  if (parts.length !== 2) return null;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  const validRange =
    !Number.isNaN(hours) &&
    !Number.isNaN(minutes) &&
    hours >= 0 &&
    hours <= 23 &&
    minutes >= 0 &&
    minutes <= 59;
  return validRange ? hours * 60 + minutes : null;
}

export function getMasterData(): MasterDataState {
  return readStorage<MasterDataState>(MASTER_KEY, {
    trayek: MASTER_TRAYEK,
    armada: MASTER_ARMADA,
    shelter: MASTER_SHELTER,
  });
}

export function addMasterArmada(item: MasterArmada): MasterDataState {
  return updateMasterField("armada", item);
}

export function addMasterShelter(item: MasterShelter): MasterDataState {
  return updateMasterField("shelter", item);
}

export function addMasterTrayek(item: MasterTrayek): MasterDataState {
  return updateMasterField("trayek", item);
}

export function updateMasterArmada(
  prevNopol: string,
  nextItem: MasterArmada
): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    armada: current.armada.map((a) => (a.nopol === prevNopol ? nextItem : a)),
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function deleteMasterArmada(nopol: string): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    armada: current.armada.filter((a) => a.nopol !== nopol),
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function updateMasterTrayek(
  prevKode: string,
  nextItem: MasterTrayek
): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    trayek: current.trayek.map((t) => (t.kode === prevKode ? nextItem : t)),
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function deleteMasterTrayek(kode: string): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    trayek: current.trayek.filter((t) => t.kode !== kode),
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function updateMasterShelter(
  prevNama: string,
  nextItem: MasterShelter
): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    shelter: current.shelter.map((s) => (s.nama === prevNama ? nextItem : s)),
  };
  writeStorage(MASTER_KEY, next);
  return next;
}

export function deleteMasterShelter(nama: string): MasterDataState {
  const current = getMasterData();
  const next: MasterDataState = {
    ...current,
    shelter: current.shelter.filter((s) => s.nama !== nama),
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
  return prependRecord<StatusLogEntry>(
    LOGS_KEY,
    SEED_LOGS,
    {
      id: `log-${Date.now()}`,
      waktu: nowTimeWib(),
      pelaku,
      peran,
      aksi,
      detail,
    },
    30
  );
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

  let closestDiff: number | null = null;
  for (const rec of records) {
    if (rec.trayekKode !== trayekKode) continue;
    const recMinutes = timeStringToMinutes(rec.jamAktual);
    if (recMinutes === null) continue;
    const diff = targetMinutes - recMinutes;
    if (diff >= 0 && (closestDiff === null || diff < closestDiff)) {
      closestDiff = diff;
    }
  }
  return closestDiff;
}

function findDuplicateDeparture(
  armadaNopol: string,
  inputMinutes: number,
  records: KeberangkatanRecord[],
  excludeId?: string
): KeberangkatanRecord | undefined {
  return records.find((rec) => {
    if (excludeId && rec.id === excludeId) return false;
    if (rec.armadaNopol !== armadaNopol) return false;
    const recMinutes = timeStringToMinutes(rec.jamAktual);
    return recMinutes !== null && Math.abs(recMinutes - inputMinutes) <= 5;
  });
}

export function validateKeberangkatanInput(
  input: KeberangkatanInput,
  existingRecords: KeberangkatanRecord[],
  excludeId?: string
): KeberangkatanValidation {
  const fieldErrors: Partial<Record<keyof KeberangkatanInput, string>> = {};
  const flags: ValidationFlag[] = [];

  if (!input.trayekKode) fieldErrors.trayekKode = "Pilih kode rute terlebih dahulu.";
  if (!input.armadaNopol) fieldErrors.armadaNopol = "Pilih nopol armada yang berangkat.";
  if (!input.shelterNama) fieldErrors.shelterNama = "Pilih shelter asal keberangkatan.";
  if (!input.zona) fieldErrors.zona = "Pilih zona jalur terminal.";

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
  if (hasEmpty) flags.push("kosong");

  // Deteksi catatan ganda untuk armada yang sama dalam rentang <= 5 menit
  let hasDuplicate = false;
  if (input.armadaNopol && inputMinutes !== null) {
    const dup = findDuplicateDeparture(
      input.armadaNopol,
      inputMinutes,
      existingRecords,
      excludeId
    );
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
      fieldErrors.jumlahPenumpang ??=
        "Penumpang melebihi kapasitas wajar Jaklingko (7-9 kursi per unit).";
    } else if (paxNum === 0) {
      hasSelisih = true;
      flags.push("selisih");
      fieldErrors.jumlahPenumpang ??=
        "Jumlah penumpang 0. Pastikan armada memang berangkat kosong.";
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
  const newRecord: KeberangkatanRecord = {
    id: `dep-${Date.now()}`,
    tanggal: getTodayIsoDate(),
    armadaNopol: input.armadaNopol,
    trayekKode: input.trayekKode,
    shelterNama: input.shelterNama,
    zona: input.zona as ZonaJalur,
    jamAktual: input.jamAktual,
    waktuServer: `${new Date().toTimeString().slice(0, 8)} WIB`,
    jumlahPenumpang: Number(input.jumlahPenumpang.trim()),
    kapasitasKursi: armadaMeta?.kapasitasKursi ?? STANDARD_JAKLINGKO_CAPACITY,
    jedaMenit: computeJedaMenit(input.trayekKode, input.jamAktual, existing),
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

  const parsedMinutes = timeStringToMinutes(jamAktual);
  if (!jamAktual || parsedMinutes === null) {
    return {
      ok: false,
      records: existing,
      message: "Isi jam aktual dengan format HH:MM yang benar.",
    };
  }

  const dup = findDuplicateDeparture(
    target.armadaNopol,
    parsedMinutes,
    existing,
    id
  );
  if (dup) {
    return {
      ok: false,
      records: existing,
      message: `Armada ${target.armadaNopol} sudah tercatat pukul ${dup.jamAktual} (selisih <= 5 menit).`,
    };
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

  const otherRecords = existing.filter((r) => r.id !== id);
  const updatedJeda = computeJedaMenit(
    target.trayekKode,
    jamAktual,
    otherRecords
  );

  const updated = mapRecordById(DEPARTURES_KEY, SEED_DEPARTURES, id, (rec) => ({
    ...rec,
    jumlahPenumpang,
    jamAktual,
    jedaMenit: updatedJeda,
    status: "Dicatat" as const,
    validationFlags: [],
    catatanValidasi: undefined,
  }));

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
    if (rec.status !== "Dicatat") return rec;
    count += 1;
    return { ...rec, status: "Siap Diperiksa" as const };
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

  const updated = mapRecordById(DEPARTURES_KEY, SEED_DEPARTURES, id, (rec) => {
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

  const tanggal = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const submissions = prependRecord<UptajSubmission>(UPTAJ_KEY, SEED_UPTAJ, {
    id: `uptaj-${Date.now()}`,
    tanggal,
    waktuKirim: nowTimeWib(),
    pengirim: actorName,
    jumlahArmada: ready.length,
    totalPenumpang,
    catatan: catatan.trim() || "Rekap keberangkatan harian format UPTAJ.",
  });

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
  return prependRecord<PelanggaranRecord>(VIOLATIONS_KEY, SEED_VIOLATIONS, {
    ...payload,
    id: `vio-${Date.now()}`,
    tanggal: payload.tanggal ?? getTodayIsoDate(),
    waktuCatat: nowTimeWib(),
    statusSanksi: payload.penetapanSanksi ? "Sanksi Aktif" : "Temuan Rekap",
  });
}

export function updateViolation(
  id: string,
  patch: Partial<
    Pick<
      PelanggaranRecord,
      | "armadaNopol"
      | "trayekKode"
      | "kategori"
      | "zona"
      | "kodeSigap"
      | "uraian"
      | "penetapanSanksi"
      | "lamaHariSanksi"
    >
  >
): PelanggaranRecord[] {
  return mapRecordById(VIOLATIONS_KEY, SEED_VIOLATIONS, id, (v) => {
    const nextSanction =
      patch.penetapanSanksi !== undefined
        ? patch.penetapanSanksi
        : v.penetapanSanksi;
    const nextStatus =
      v.statusSanksi === "Sanksi Selesai"
        ? "Sanksi Selesai"
        : nextSanction
          ? "Sanksi Aktif"
          : "Temuan Rekap";
    return {
      ...v,
      ...patch,
      statusSanksi: nextStatus,
    };
  });
}

export function deleteViolation(id: string): PelanggaranRecord[] {
  const existing = getViolations();
  const updated = existing.filter((v) => v.id !== id);
  writeStorage(VIOLATIONS_KEY, updated);
  return updated;
}

export function completeViolationSanction(id: string): PelanggaranRecord[] {
  return mapRecordById(VIOLATIONS_KEY, SEED_VIOLATIONS, id, (v) => ({
    ...v,
    statusSanksi: "Sanksi Selesai" as const,
  }));
}

export function getManagedUsers(): ManagedUser[] {
  return readStorage<ManagedUser[]>(USERS_KEY, SEED_USERS);
}

export function addManagedUser(
  user: Omit<ManagedUser, "id" | "aktif">
): ManagedUser[] {
  return prependRecord<ManagedUser>(USERS_KEY, SEED_USERS, {
    ...user,
    id: `usr-${Date.now()}`,
    aktif: true,
  });
}

export function toggleManagedUserStatus(id: string): ManagedUser[] {
  return mapRecordById(USERS_KEY, SEED_USERS, id, (u) => ({
    ...u,
    aktif: !u.aktif,
  }));
}

export function updateManagedUser(
  id: string,
  patch: Partial<Pick<ManagedUser, "nama" | "role" | "jabatan" | "shift">>
): ManagedUser[] {
  return mapRecordById(USERS_KEY, SEED_USERS, id, (u) => ({
    ...u,
    ...patch,
  }));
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
  return prependRecord<ShiftPenggantiRecord>(
    REPLACEMENTS_KEY,
    SEED_REPLACEMENTS,
    {
      ...payload,
      id: `rep-${Date.now()}`,
      status: "Aktif",
    }
  );
}

export function completeShiftReplacement(id: string): ShiftPenggantiRecord[] {
  return mapRecordById(REPLACEMENTS_KEY, SEED_REPLACEMENTS, id, (r) => ({
    ...r,
    status: "Selesai" as const,
  }));
}

export function resetAllSijakData(): void {
  writeStorage(DEPARTURES_KEY, SEED_DEPARTURES);
  writeStorage(LOGS_KEY, SEED_LOGS);
  writeStorage(UPTAJ_KEY, SEED_UPTAJ);
  writeStorage(VIOLATIONS_KEY, SEED_VIOLATIONS);
  writeStorage(USERS_KEY, SEED_USERS);
  writeStorage(MASTER_KEY, {
    trayek: MASTER_TRAYEK,
    armada: MASTER_ARMADA,
    shelter: MASTER_SHELTER,
  });
  writeStorage(REPLACEMENTS_KEY, SEED_REPLACEMENTS);
}
