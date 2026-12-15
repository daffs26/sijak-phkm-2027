import type {
  AppRoute,
  AuthResult,
  ManagedUser,
  SijakRole,
  SijakSession,
  SijakUser,
} from "@/types/sijak";

const SESSION_KEY = "sijak_session_v1";
const MANAGED_USERS_KEY = "sijak_managed_users_v1";
export const DEMO_PASSWORD = "sijak2026";

export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE !== "false";

export const ROLE_LABELS: Record<SijakRole, string> = {
  petugas_lapangan: "Petugas Lapangan",
  danru: "Danru",
  staf_terminal: "Staf Terminal",
  pengawas_pimpinan: "Pengawas / Pimpinan",
  administrator: "Administrator",
};

export const ROLE_ALLOWED_ROUTES: Record<SijakRole, AppRoute[]> = {
  petugas_lapangan: ["/beranda", "/lapangan/input", "/data-harian"],
  danru: ["/beranda", "/lapangan/input", "/data-harian"],
  staf_terminal: ["/beranda", "/pemeriksaan", "/laporan"],
  pengawas_pimpinan: ["/beranda", "/pemantauan", "/pelanggaran", "/laporan"],
  administrator: [
    "/beranda",
    "/admin",
    "/lapangan/input",
    "/data-harian",
    "/pemeriksaan",
    "/pemantauan",
    "/pelanggaran",
    "/laporan",
  ],
};

export const DEMO_ACCOUNTS: SijakUser[] = [
  {
    id: "usr-01",
    nip: "1994031501",
    email: "petugas@dishub.jakarta.go.id",
    nama: "Budi Santoso",
    role: "petugas_lapangan",
    jabatan: "Anggota Checker Lapangan",
    terminal: "Terminal Pulogadung",
    shift: "Shift Pagi (06.00 - 14.00)",
  },
  {
    id: "usr-02",
    nip: "1989072102",
    email: "danru@dishub.jakarta.go.id",
    nama: "Hendra Wijaya",
    role: "danru",
    jabatan: "Komandan Regu (Danru)",
    terminal: "Terminal Pulogadung",
    shift: "Shift Pagi (06.00 - 14.00)",
  },
  {
    id: "usr-03",
    nip: "1991110403",
    email: "staf@dishub.jakarta.go.id",
    nama: "Restu Amalia",
    role: "staf_terminal",
    jabatan: "Staf Rekapitulasi Terminal",
    terminal: "Terminal Pulogadung",
  },
  {
    id: "usr-04",
    nip: "1982051004",
    email: "pengawas@dishub.jakarta.go.id",
    nama: "Aceng Suryana",
    role: "pengawas_pimpinan",
    jabatan: "Ketua Pengawas / Kasatpel",
    terminal: "Terminal Pulogadung",
  },
  {
    id: "usr-05",
    nip: "1996012805",
    email: "admin@dishub.jakarta.go.id",
    nama: "Muhammad Daffa",
    role: "administrator",
    jabatan: "Administrator Sistem SIJAK",
    terminal: "Terminal Pulogadung",
  },
];

let cachedSession: SijakSession | null | undefined;
let storageListenerBound = false;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function ensureStorageSync(): void {
  if (!isBrowser() || storageListenerBound) return;
  storageListenerBound = true;
  window.addEventListener("storage", (event) => {
    if (event.key === SESSION_KEY || event.key === null) {
      cachedSession = undefined;
    }
  });
}

function createSessionObject(user: SijakUser, rememberMe: boolean): SijakSession {
  const now = Date.now();
  const durationMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  return {
    user,
    rememberMe,
    loggedInAt: new Date(now).toISOString(),
    expiresAt: new Date(now + durationMs).toISOString(),
  };
}

export function saveSession(user: SijakUser, rememberMe: boolean): SijakSession {
  const session = createSessionObject(user, rememberMe);
  if (!isBrowser()) return session;

  ensureStorageSync();
  const serialized = JSON.stringify(session);
  window.localStorage.removeItem(SESSION_KEY);
  window.sessionStorage.removeItem(SESSION_KEY);

  if (rememberMe) {
    window.localStorage.setItem(SESSION_KEY, serialized);
  } else {
    window.sessionStorage.setItem(SESSION_KEY, serialized);
  }
  cachedSession = session;
  return session;
}

export function getSession(): SijakSession | null {
  if (!isBrowser()) return null;
  ensureStorageSync();

  if (cachedSession !== undefined) {
    if (
      cachedSession &&
      new Date(cachedSession.expiresAt).getTime() <= Date.now()
    ) {
      clearSession();
      return null;
    }
    return cachedSession;
  }

  const raw =
    window.localStorage.getItem(SESSION_KEY) ??
    window.sessionStorage.getItem(SESSION_KEY);

  if (!raw) {
    cachedSession = null;
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as SijakSession;
    if (!parsed?.user?.role || !parsed.expiresAt) {
      clearSession();
      return null;
    }

    const isExpired = new Date(parsed.expiresAt).getTime() <= Date.now();
    if (isExpired) {
      clearSession();
      return null;
    }

    cachedSession = parsed;
    return parsed;
  } catch {
    clearSession();
    return null;
  }
}

export function clearSession(): void {
  cachedSession = null;
  if (!isBrowser()) return;
  window.localStorage.removeItem(SESSION_KEY);
  window.sessionStorage.removeItem(SESSION_KEY);
}

function readManagedAccounts(): ManagedUser[] {
  const fallback = DEMO_ACCOUNTS.map((acc) => ({ ...acc, aktif: true }));
  if (!isBrowser()) return fallback;

  const raw = window.localStorage.getItem(MANAGED_USERS_KEY);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw) as ManagedUser[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function authenticateUser(
  identifier: string,
  password: string,
  rememberMe: boolean
): AuthResult {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized || !password) {
    return {
      ok: false,
      message: "Isi NIP atau email beserta kata sandinya terlebih dahulu.",
    };
  }

  const accounts = readManagedAccounts();
  const matchedUser = accounts.find(
    (acc) =>
      acc.nip.toLowerCase() === normalized ||
      acc.email.toLowerCase() === normalized
  );

  const validPassword = matchedUser?.password ?? DEMO_PASSWORD;
  if (!matchedUser || password !== validPassword) {
    return {
      ok: false,
      message: "NIP, email, atau kata sandi salah. Periksa lagi lalu coba masuk.",
    };
  }

  if (!matchedUser.aktif) {
    return {
      ok: false,
      message:
        "Akun Anda sedang dinonaktifkan. Hubungi Administrator Terminal.",
    };
  }

  const session = saveSession(matchedUser, rememberMe);
  return { ok: true, session };
}

export function loginDemoRole(
  role: SijakRole,
  rememberMe: boolean
): AuthResult {
  const accounts = readManagedAccounts();
  const matchedUser =
    accounts.find((acc) => acc.role === role && acc.aktif) ??
    DEMO_ACCOUNTS.find((acc) => acc.role === role);
  if (!matchedUser) {
    return { ok: false, message: "Akun contoh untuk peran ini belum tersedia." };
  }
  const session = saveSession(matchedUser, rememberMe);
  return { ok: true, session };
}

export function verifyAndChangePassword(
  userId: string,
  currentPassword: string,
  nextPassword: string
): { ok: boolean; message: string } {
  const accounts = readManagedAccounts();
  const target = accounts.find((acc) => acc.id === userId);
  if (!target) {
    return { ok: false, message: "Akun tidak ditemukan." };
  }

  const activePassword = target.password ?? DEMO_PASSWORD;
  if (currentPassword !== activePassword) {
    return { ok: false, message: "Kata sandi lama tidak sesuai." };
  }

  if (nextPassword.trim().length < 6) {
    return {
      ok: false,
      message: "Kata sandi baru minimal 6 karakter.",
    };
  }

  const updated = accounts.map((acc) =>
    acc.id === userId ? { ...acc, password: nextPassword.trim() } : acc
  );
  if (isBrowser()) {
    window.localStorage.setItem(MANAGED_USERS_KEY, JSON.stringify(updated));
  }
  return { ok: true, message: "Kata sandi berhasil diperbarui." };
}

export function canAccessRoute(role: SijakRole, route: AppRoute): boolean {
  return ROLE_ALLOWED_ROUTES[role].includes(route);
}