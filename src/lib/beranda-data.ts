import type { AppRoute, DepartureStatus, SijakRole } from "@/types/sijak";

export type NavIconKey =
  | "beranda"
  | "input"
  | "data-harian"
  | "pemeriksaan"
  | "pemantauan"
  | "pelanggaran"
  | "laporan"
  | "admin";

export interface NavItemConfig {
  href: AppRoute;
  label: string;
  shortLabel: string;
  hint: string;
  icon: NavIconKey;
  roles: SijakRole[];
}

export interface RoleKpiCard {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaDirection: "up" | "down" | "flat";
  compareLabel: string;
  featured?: boolean;
  icon: "bus" | "users" | "alert" | "clock";
}

export interface ChartBarPoint {
  label: string;
  current: number;
  target: number;
  secondaryLabel: string;
  secondaryValue: string;
}

export interface GaugeSummary {
  title: string;
  percent: number;
  centerLabel: string;
  leftMetricLabel: string;
  leftMetricValue: string;
  leftMetricBadge: string;
  rightMetricLabel: string;
  rightMetricValue: string;
  rightMetricBadge: string;
}

export interface CompactDataRow {
  id: string;
  kode: string;
  trayek: string;
  shelter: string;
  jam: string;
  penumpang: string;
  status: DepartureStatus;
}

export interface RoleReminder {
  id: string;
  title: string;
  detail: string;
  time: string;
  severity: "warning" | "info" | "success";
  href: AppRoute;
}

export interface RoleBerandaContent {
  summaryLine: string;
  primaryCtaLabel: string;
  primaryCtaHref: AppRoute;
  secondaryCtaLabel: string;
  secondaryCtaHref: AppRoute;
  chartTitle: string;
  chartSeriesToday: ChartBarPoint[];
  chartSeriesWeek: ChartBarPoint[];
  gauge: GaugeSummary;
  tableTitle: string;
  tableHref: AppRoute;
  rows: CompactDataRow[];
  kpis: RoleKpiCard[];
  reminders: RoleReminder[];
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    href: "/beranda",
    label: "Beranda",
    shortLabel: "Beranda",
    hint: "Ringkasan operasional hari ini",
    icon: "beranda",
    roles: [
      "petugas_lapangan",
      "danru",
      "staf_terminal",
      "pengawas_pimpinan",
      "administrator",
    ],
  },
  {
    href: "/lapangan/input",
    label: "Catat Keberangkatan",
    shortLabel: "Catat",
    hint: "Input bus, jam, dan penumpang",
    icon: "input",
    roles: ["petugas_lapangan", "danru", "administrator"],
  },
  {
    href: "/data-harian",
    label: "Data Harian",
    shortLabel: "Data",
    hint: "Lihat catatan dan serah shift",
    icon: "data-harian",
    roles: ["petugas_lapangan", "danru", "administrator"],
  },
  {
    href: "/pemeriksaan",
    label: "Pemeriksaan Staf",
    shortLabel: "Periksa",
    hint: "Periksa data sebelum dikirim",
    icon: "pemeriksaan",
    roles: ["staf_terminal", "administrator"],
  },
  {
    href: "/pemantauan",
    label: "Pemantauan",
    shortLabel: "Pantau",
    hint: "Pantau rute dan kepadatan shelter",
    icon: "pemantauan",
    roles: ["pengawas_pimpinan", "administrator"],
  },
  {
    href: "/pelanggaran",
    label: "Pelanggaran",
    shortLabel: "Pelanggaran",
    hint: "Catat temuan dan sanksi bus",
    icon: "pelanggaran",
    roles: ["pengawas_pimpinan", "administrator"],
  },
  {
    href: "/laporan",
    label: "Laporan UPTAJ",
    shortLabel: "Laporan",
    hint: "Unduh arsip CSV dan cetak PDF",
    icon: "laporan",
    roles: ["staf_terminal", "pengawas_pimpinan", "administrator"],
  },
  {
    href: "/admin",
    label: "Pengaturan Admin",
    shortLabel: "Kelola",
    hint: "Atur petugas, bus, rute, dan shift",
    icon: "admin",
    roles: ["administrator"],
  },
];

const DEFAULT_TODAY_CHART: ChartBarPoint[] = [
  { label: "06.00", current: 18, target: 22, secondaryLabel: "Penumpang", secondaryValue: "245" },
  { label: "08.00", current: 28, target: 30, secondaryLabel: "Penumpang", secondaryValue: "412" },
  { label: "10.00", current: 20, target: 24, secondaryLabel: "Penumpang", secondaryValue: "286" },
  { label: "12.00", current: 24, target: 26, secondaryLabel: "Penumpang", secondaryValue: "330" },
  { label: "14.00", current: 16, target: 22, secondaryLabel: "Penumpang", secondaryValue: "218" },
  { label: "16.00", current: 31, target: 32, secondaryLabel: "Penumpang", secondaryValue: "451" },
  { label: "18.00", current: 22, target: 25, secondaryLabel: "Penumpang", secondaryValue: "294" },
];

const DEFAULT_WEEK_CHART: ChartBarPoint[] = [
  { label: "Sen", current: 112, target: 120, secondaryLabel: "Penumpang", secondaryValue: "1.640" },
  { label: "Sel", current: 118, target: 120, secondaryLabel: "Penumpang", secondaryValue: "1.710" },
  { label: "Rab", current: 124, target: 125, secondaryLabel: "Penumpang", secondaryValue: "1.825" },
  { label: "Kam", current: 109, target: 120, secondaryLabel: "Penumpang", secondaryValue: "1.590" },
  { label: "Jum", current: 132, target: 135, secondaryLabel: "Penumpang", secondaryValue: "1.942" },
  { label: "Sab", current: 96, target: 110, secondaryLabel: "Penumpang", secondaryValue: "1.320" },
  { label: "Min", current: 84, target: 100, secondaryLabel: "Penumpang", secondaryValue: "1.145" },
];

const DEFAULT_ROWS: CompactDataRow[] = [
  {
    id: "row-1",
    kode: "B 1420 JKL",
    trayek: "JAK-24",
    shelter: "Shelter Timur 1",
    jam: "08:05",
    penumpang: "9",
    status: "Dicatat",
  },
  {
    id: "row-2",
    kode: "B 1892 JKL",
    trayek: "JAK-41",
    shelter: "Shelter Barat 2",
    jam: "08:11",
    penumpang: "12",
    status: "Cek Ulang",
  },
  {
    id: "row-3",
    kode: "B 1104 JKL",
    trayek: "JAK-33",
    shelter: "Shelter Timur 2",
    jam: "08:16",
    penumpang: "8",
    status: "Diperiksa",
  },
  {
    id: "row-4",
    kode: "B 1655 JKL",
    trayek: "JAK-17",
    shelter: "Shelter Utama",
    jam: "08:21",
    penumpang: "7",
    status: "Terkirim",
  },
];

export const BERANDA_BY_ROLE: Record<SijakRole, RoleBerandaContent> = {
  petugas_lapangan: {
    summaryLine: "Catatan keberangkatan shift pagi (contoh data)",
    primaryCtaLabel: "Catat Keberangkatan",
    primaryCtaHref: "/lapangan/input",
    secondaryCtaLabel: "Data Harian",
    secondaryCtaHref: "/data-harian",
    chartTitle: "Keberangkatan per Jam",
    chartSeriesToday: DEFAULT_TODAY_CHART,
    chartSeriesWeek: DEFAULT_WEEK_CHART,
    gauge: {
      title: "Ketepatan Jadwal 5 Menit",
      percent: 86,
      centerLabel: "Tepat Jadwal",
      leftMetricLabel: "Tepat Waktu",
      leftMetricValue: "36",
      leftMetricBadge: "86%",
      rightMetricLabel: "Perlu Dicek",
      rightMetricValue: "2",
      rightMetricBadge: "Selisih",
    },
    tableTitle: "Catatan Terbaru",
    tableHref: "/data-harian",
    rows: DEFAULT_ROWS,
    kpis: [
      {
        id: "tercatat",
        label: "Keberangkatan",
        value: "42",
        delta: "+10,5%",
        deltaDirection: "up",
        compareLabel: "Kemarin: 38 armada",
        featured: true,
        icon: "bus",
      },
      {
        id: "penumpang",
        label: "Penumpang",
        value: "618",
        delta: "+7,5%",
        deltaDirection: "up",
        compareLabel: "Kemarin: 575 orang",
        icon: "users",
      },
      {
        id: "validasi",
        label: "Perlu Dicek",
        value: "2",
        delta: "Selisih",
        deltaDirection: "down",
        compareLabel: "Ada selisih angka",
        icon: "alert",
      },
      {
        id: "headway",
        label: "Rata-Rata Jeda",
        value: "5,4m",
        delta: "Batas 5m",
        deltaDirection: "flat",
        compareLabel: "Kemarin: 6,1 menit",
        icon: "clock",
      },
    ],
    reminders: [
      {
        id: "rem-pl-1",
        title: "2 catatan selisih penumpang",
        detail: "Cek ulang rute JAK-24 dan JAK-41 sebelum ganti shift.",
        time: "10 menit lalu",
        severity: "warning",
        href: "/data-harian",
      },
      {
        id: "rem-pl-2",
        title: "Jeda berangkat shelter timur",
        detail: "Catat jam aktual begitu armada keluar jalur.",
        time: "35 menit lalu",
        severity: "info",
        href: "/lapangan/input",
      },
    ],
  },

  danru: {
    summaryLine: "Pantau catatan regu sebelum serah terima shift (contoh data)",
    primaryCtaLabel: "Serah Terima Shift",
    primaryCtaHref: "/data-harian",
    secondaryCtaLabel: "Catat Lapangan",
    secondaryCtaHref: "/lapangan/input",
    chartTitle: "Keberangkatan Regu per Jam",
    chartSeriesToday: DEFAULT_TODAY_CHART,
    chartSeriesWeek: DEFAULT_WEEK_CHART,
    gauge: {
      title: "Kelengkapan Data Shift",
      percent: 94,
      centerLabel: "Siap Serah Terima",
      leftMetricLabel: "Data Bersih",
      leftMetricValue: "66",
      leftMetricBadge: "97%",
      rightMetricLabel: "Perlu Dicek",
      rightMetricValue: "2",
      rightMetricBadge: "Selisih",
    },
    tableTitle: "Rekap Regu Terakhir",
    tableHref: "/data-harian",
    rows: DEFAULT_ROWS,
    kpis: [
      {
        id: "regu-trip",
        label: "Total Regu",
        value: "68",
        delta: "+6,2%",
        deltaDirection: "up",
        compareLabel: "Kemarin: 64 armada",
        featured: true,
        icon: "bus",
      },
      {
        id: "regu-pax",
        label: "Penumpang Regu",
        value: "1.024",
        delta: "+5,1%",
        deltaDirection: "up",
        compareLabel: "Kemarin: 974 orang",
        icon: "users",
      },
      {
        id: "regu-flag",
        label: "Perlu Dicek",
        value: "2",
        delta: "Selisih",
        deltaDirection: "down",
        compareLabel: "Kolom kosong atau ganda",
        icon: "alert",
      },
      {
        id: "shift-status",
        label: "Akhir Shift",
        value: "14:00",
        delta: "Hari ini",
        deltaDirection: "flat",
        compareLabel: "Siap diperiksa Staf",
        icon: "clock",
      },
    ],
    reminders: [
      {
        id: "rem-dr-1",
        title: "2 catatan menunggu cek Danru",
        detail: "Periksa dulu sebelum menandai serah terima shift pagi.",
        time: "15 menit lalu",
        severity: "warning",
        href: "/data-harian",
      },
      {
        id: "rem-dr-2",
        title: "Ganti shift pukul 14.00",
        detail: "Tandai Siap Diperiksa Staf di halaman Data Harian.",
        time: "1 jam lalu",
        severity: "info",
        href: "/data-harian",
      },
    ],
  },

  staf_terminal: {
    summaryLine: "Cek catatan shift dan siapkan laporan UPTAJ (contoh data)",
    primaryCtaLabel: "Periksa Data",
    primaryCtaHref: "/pemeriksaan",
    secondaryCtaLabel: "Ekspor UPTAJ",
    secondaryCtaHref: "/laporan",
    chartTitle: "Data Masuk per Jam",
    chartSeriesToday: DEFAULT_TODAY_CHART,
    chartSeriesWeek: DEFAULT_WEEK_CHART,
    gauge: {
      title: "Progres Cek Staf",
      percent: 91,
      centerLabel: "Sudah Diperiksa",
      leftMetricLabel: "Selesai",
      leftMetricValue: "62",
      leftMetricBadge: "91%",
      rightMetricLabel: "Menunggu",
      rightMetricValue: "4",
      rightMetricBadge: "Dicatat",
    },
    tableTitle: "Antrean Pemeriksaan",
    tableHref: "/pemeriksaan",
    rows: DEFAULT_ROWS,
    kpis: [
      {
        id: "diperiksa",
        label: "Sudah Diperiksa",
        value: "62",
        delta: "91%",
        deltaDirection: "up",
        compareLabel: "Dari 68 catatan masuk",
        featured: true,
        icon: "bus",
      },
      {
        id: "antrean",
        label: "Menunggu Cek",
        value: "4",
        delta: "Baru",
        deltaDirection: "flat",
        compareLabel: "Kiriman shift pagi",
        icon: "clock",
      },
      {
        id: "kurang",
        label: "Belum Lengkap",
        value: "2",
        delta: "Dikembalikan",
        deltaDirection: "down",
        compareLabel: "Menunggu perbaikan",
        icon: "alert",
      },
      {
        id: "uptaj",
        label: "Total Penumpang",
        value: "1.942",
        delta: "+8,4%",
        deltaDirection: "up",
        compareLabel: "Rekap kirim UPTAJ",
        icon: "users",
      },
    ],
    reminders: [
      {
        id: "rem-st-1",
        title: "Laporan hari ini belum dikirim ke UPTAJ",
        detail: "Pastikan seluruh catatan sudah berstatus Diperiksa sebelum kirim.",
        time: "20 menit lalu",
        severity: "warning",
        href: "/pemeriksaan",
      },
      {
        id: "rem-st-2",
        title: "2 catatan dikembalikan ke regu",
        detail: "Menunggu petugas melengkapi jumlah penumpang.",
        time: "45 menit lalu",
        severity: "info",
        href: "/pemeriksaan",
      },
    ],
  },

  pengawas_pimpinan: {
    summaryLine: "Pantau trafik terminal hari ini dibanding kemarin (contoh data)",
    primaryCtaLabel: "Buka Pemantauan",
    primaryCtaHref: "/pemantauan",
    secondaryCtaLabel: "Pelanggaran",
    secondaryCtaHref: "/pelanggaran",
    chartTitle: "Trafik Armada Hari Ini",
    chartSeriesToday: DEFAULT_TODAY_CHART,
    chartSeriesWeek: DEFAULT_WEEK_CHART,
    gauge: {
      title: "Kedisiplinan Armada",
      percent: 82,
      centerLabel: "Patuh Jadwal",
      leftMetricLabel: "Penumpang",
      leftMetricValue: "1.942",
      leftMetricBadge: "+8,4%",
      rightMetricLabel: "Kena Sanksi",
      rightMetricValue: "2",
      rightMetricBadge: "1-7 Hari",
    },
    tableTitle: "Pantauan Terkini",
    tableHref: "/pemantauan",
    rows: DEFAULT_ROWS,
    kpis: [
      {
        id: "penumpang-total",
        label: "Total Penumpang",
        value: "1.942",
        delta: "+8,4%",
        deltaDirection: "up",
        compareLabel: "Kemarin: 1.791 orang",
        featured: true,
        icon: "users",
      },
      {
        id: "armada-aktif",
        label: "Armada Jalan",
        value: "54",
        delta: "+3,8%",
        deltaDirection: "up",
        compareLabel: "12 rute beroperasi",
        icon: "bus",
      },
      {
        id: "sanksi",
        label: "Pelanggaran",
        value: "2",
        delta: "Aktif",
        deltaDirection: "down",
        compareLabel: "Larangan narik 1-7 hr",
        icon: "alert",
      },
      {
        id: "rata-rata",
        label: "Rata-Rata Jeda",
        value: "6,2m",
        delta: "Batas 5m",
        deltaDirection: "flat",
        compareLabel: "Kemarin: 6,5 menit",
        icon: "clock",
      },
    ],
    reminders: [
      {
        id: "rem-pw-1",
        title: "2 armada menunda berangkat di atas 12 menit",
        detail: "Rute JAK-33 perlu ditinjau untuk sanksi.",
        time: "12 menit lalu",
        severity: "warning",
        href: "/pelanggaran",
      },
      {
        id: "rem-pw-2",
        title: "Penumpang Shelter Barat naik 14%",
        detail: "Kepadatan mulai terlihat sejak pukul 07.30.",
        time: "50 menit lalu",
        severity: "info",
        href: "/pemantauan",
      },
    ],
  },

  administrator: {
    summaryLine: "Kelola akun petugas, data armada, dan pengganti shift (contoh data)",
    primaryCtaLabel: "Kelola Admin",
    primaryCtaHref: "/admin",
    secondaryCtaLabel: "Pemantauan",
    secondaryCtaHref: "/pemantauan",
    chartTitle: "Aktivitas Pencatatan per Jam",
    chartSeriesToday: DEFAULT_TODAY_CHART,
    chartSeriesWeek: DEFAULT_WEEK_CHART,
    gauge: {
      title: "Kesiapan Pos & Armada",
      percent: 96,
      centerLabel: "Pos Terisi",
      leftMetricLabel: "Akun Aktif",
      leftMetricValue: "28",
      leftMetricBadge: "5 Peran",
      rightMetricLabel: "Pengganti",
      rightMetricValue: "1",
      rightMetricBadge: "Shift Siang",
    },
    tableTitle: "Catatan Terakhir",
    tableHref: "/admin",
    rows: DEFAULT_ROWS,
    kpis: [
      {
        id: "pengguna",
        label: "Akun Aktif",
        value: "28",
        delta: "5 Peran",
        deltaDirection: "up",
        compareLabel: "Semua petugas terdaftar",
        featured: true,
        icon: "users",
      },
      {
        id: "master",
        label: "Armada Terdaftar",
        value: "64",
        delta: "12 Rute",
        deltaDirection: "up",
        compareLabel: "Data induk terminal",
        icon: "bus",
      },
      {
        id: "pengganti",
        label: "Petugas Pengganti",
        value: "1",
        delta: "Shift Siang",
        deltaDirection: "down",
        compareLabel: "Mengganti petugas cuti",
        icon: "alert",
      },
      {
        id: "shelter",
        label: "Shelter & Zona",
        value: "8 / 4",
        delta: "Aktif",
        deltaDirection: "flat",
        compareLabel: "Jalur umum dan khusus",
        icon: "clock",
      },
    ],
    reminders: [
      {
        id: "rem-ad-1",
        title: "1 checker shift siang mengajukan cuti",
        detail: "Pastikan petugas pengganti di Shelter 2 sudah ditugaskan.",
        time: "25 menit lalu",
        severity: "warning",
        href: "/admin",
      },
      {
        id: "rem-ad-2",
        title: "2 armada baru masuk daftar operator KWK",
        detail: "Cek kode rute dan zona sebelum shift malam.",
        time: "2 jam lalu",
        severity: "info",
        href: "/admin",
      },
    ],
  },
};
