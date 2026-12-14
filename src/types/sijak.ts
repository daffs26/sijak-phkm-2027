export type SijakRole =
  | "petugas_lapangan"
  | "danru"
  | "staf_terminal"
  | "pengawas_pimpinan"
  | "administrator";

export type AppRoute = 
    | "/beranda"
    |"/lapangan/input"
    |"/data-harian"
    |"/pemeriksaan"
    |"/pemantauan"
    |"/pelanggaran"
    |"/laporan"
    |"/admin"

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