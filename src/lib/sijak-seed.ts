import { DEMO_ACCOUNTS } from "@/lib/session";
import type {
  KeberangkatanRecord,
  ManagedUser,
  MasterArmada,
  MasterShelter,
  MasterTrayek,
  PelanggaranRecord,
  ShiftPenggantiRecord,
  StatusLogEntry,
  UptajSubmission,
  ZonaJalur,
} from "@/types/sijak";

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

export const SEED_DEPARTURES: KeberangkatanRecord[] = [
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

export const SEED_LOGS: StatusLogEntry[] = [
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

export const SEED_UPTAJ: UptajSubmission[] = [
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

export const SEED_VIOLATIONS: PelanggaranRecord[] = [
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

export const SEED_USERS: ManagedUser[] = DEMO_ACCOUNTS.map((acc) => ({
  ...acc,
  aktif: true,
}));

export const SEED_REPLACEMENTS: ShiftPenggantiRecord[] = [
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
