export type SijakRole =
  | "petugas_lapangan"
  | "danru"
  | "staf_terminal"
  | "pengawas_pimpinan"
  | "administrator";

export type AppRoute =
  | "/beranda"
  | "/lapangan/input"
  | "/data-harian"
  | "/pemeriksaan"
  | "/pemantauan"
  | "/pelanggaran"
  | "/laporan"
  | "/admin";

export interface SijakUser {
  id: string;
  nip: string;
  email: string;
  nama: string;
  role: SijakRole;
  jabatan: string;
  terminal: string;
  shift?: string;
}

export interface SijakSession {
  user: SijakUser;
  rememberMe: boolean;
  loggedInAt: string;
  expiresAt: string;
}

export interface AuthResult {
  ok: boolean;
  message?: string;
  session?: SijakSession;
}

export type ZonaJalur = "jalur_khusus" | "jalur_umum";

export type DepartureStatus =
  | "Dicatat"
  | "Cek Ulang"
  | "Siap Diperiksa"
  | "Diperiksa"
  | "Terkirim";

export type ValidationFlag = "kosong" | "ganda" | "selisih";

export interface MasterTrayek {
  kode: string;
  rute: string;
  targetJedaMenit: number;
}

export interface MasterArmada {
  nopol: string;
  operator: string;
  defaultTrayek: string;
  kapasitasKursi: number;
}

export interface MasterShelter {
  nama: string;
  defaultZona: ZonaJalur;
}

export interface MasterDataState {
  trayek: MasterTrayek[];
  armada: MasterArmada[];
  shelter: MasterShelter[];
}

export interface KeberangkatanRecord {
  id: string;
  tanggal?: string;
  armadaNopol: string;
  trayekKode: string;
  shelterNama: string;
  zona: ZonaJalur;
  jamAktual: string;
  waktuServer: string;
  jumlahPenumpang: number;
  kapasitasKursi: number;
  jedaMenit: number | null;
  status: DepartureStatus;
  validationFlags: ValidationFlag[];
  catatanValidasi?: string;
  dicatatOleh: string;
  shiftLabel: string;
}

export interface KeberangkatanInput {
  armadaNopol: string;
  trayekKode: string;
  shelterNama: string;
  zona: ZonaJalur | "";
  jamAktual: string;
  jumlahPenumpang: string;
}

export interface KeberangkatanValidation {
  valid: boolean;
  hasHardBlock: boolean;
  hasSelisihWarning: boolean;
  flags: ValidationFlag[];
  fieldErrors: Partial<Record<keyof KeberangkatanInput, string>>;
  summaryMessage?: string;
}

export interface StatusLogEntry {
  id: string;
  waktu: string;
  pelaku: string;
  peran: string;
  aksi: string;
  detail: string;
}

export interface UptajSubmission {
  id: string;
  tanggal: string;
  waktuKirim: string;
  pengirim: string;
  jumlahArmada: number;
  totalPenumpang: number;
  catatan: string;
}

export type KategoriPelanggaran =
  | "Menunda keberangkatan (> 5 menit)"
  | "Menyimpang jalur umum atau khusus"
  | "Berkendara ugal-ugalan"
  | "Membawa keluarga saat bertugas"
  | "Menolak penumpang prioritas"
  | "Kelengkapan armada kurang";

export type StatusSanksi = "Temuan Rekap" | "Sanksi Aktif" | "Sanksi Selesai";

export interface PelanggaranRecord {
  id: string;
  tanggal?: string;
  waktuCatat: string;
  armadaNopol: string;
  trayekKode: string;
  zona: ZonaJalur;
  kategori: KategoriPelanggaran;
  kodeSigap?: string;
  uraian: string;
  penetapanSanksi: boolean;
  lamaHariSanksi: number;
  statusSanksi: StatusSanksi;
  dicatatOleh: string;
}

export interface ManagedUser extends SijakUser {
  aktif: boolean;
  password?: string;
}

export interface ShiftPenggantiRecord {
  id: string;
  tanggal: string;
  shift: string;
  petugasAsli: string;
  alasan: "Cuti" | "Sakit" | "Libur";
  petugasPengganti: string;
  posShelter: string;
  status: "Aktif" | "Selesai";
}
