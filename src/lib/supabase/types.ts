export type Grade = "X" | "XI" | "XII";

export type FunrunStatus =
  | "wali_kelas"
  | "guru_mapel"
  | "tu"
  | "ketua_kelas"
  | "sekretaris"
  | "bendahara"
  | "siswa"
  | "kepala_sekolah"
  | "panitia";

export type MedalType = "gratis" | "berbayar" | "tanpa";
export type PaymentStatus = "tidak_perlu" | "menunggu" | "lunas";
export type TeamStatus = "terdaftar" | "diverifikasi" | "ditolak";
export type MatchStatus = "menunggu" | "berlangsung" | "selesai";

export interface ContactPerson {
  name: string;
  phone: string;
}

export interface Competition {
  id: number;
  slug: string;
  name: string;
  kind: "individual" | "team";
  format_label: string | null;
  min_members: number | null;
  max_members: number | null;
  gender_rule: "putra" | "putri" | "campuran" | "bebas" | null;
  location: string | null;
  rules: string[];
  contacts: ContactPerson[];
  is_open: boolean;
  sort: number;
}

export interface ClassItem {
  id: number;
  name: string;
  grade: Grade;
  jurusan: string;
  sort: number;
}

export interface FunrunStats {
  registered: number;
  quota: number;
  free_registered: number;
  free_quota: number;
  open_registered: number;
  open_quota: number;
  is_open: boolean;
}

export interface FunrunParticipant {
  id: string;
  code: string;
  bib_number: number;
  custom_bib?: string | null;
  full_name: string;
  status: FunrunStatus;
  class_id: number | null;
  class_name?: string | null;
  medal: MedalType;
  payment_status: PaymentStatus;
  ready_5km?: boolean;
  ready_pace9?: boolean;
  has_medical_history?: boolean;
  medical_history_note?: string | null;
  ready_schedule?: boolean;
  terms_confirmed_at?: string | null;
  created_at: string;
}

export interface TeamMember {
  name: string;
  class: string;
  gender: "L" | "P";
}

export interface Team {
  id: string;
  code: string;
  competition_id: number;
  grade: Grade;
  jurusan: string;
  rep_name: string;
  rep_phone: string;
  members: TeamMember[];
  status: TeamStatus;
  created_at: string;
}

export interface TeamPublic {
  id: string;
  competition_id: number;
  grade: Grade;
  jurusan: string;
  label: string;
  status: TeamStatus;
}

export type Side = "a" | "b";

export interface MatchRow {
  id: string;
  competition_id: number;
  round: number;
  position: number;
  is_third_place: boolean;
  slot_a: string | null;
  slot_b: string | null;
  entry_a: boolean;
  entry_b: boolean;
  golden_a: boolean;
  golden_b: boolean;
  score_a: number | null;
  score_b: number | null;
  winner: Side | null;
  status: MatchStatus;
  next_match_id: string | null;
  next_slot: Side | null;
  loser_next_match_id: string | null;
  loser_next_slot: Side | null;
  updated_at: string;
}

export interface StaffProfile {
  user_id: string;
  display_name: string;
  role: "admin" | "panitia";
  competition_ids: number[];
}

export interface GlobalSettings {
  id: boolean;
  funrun_open: boolean;
  funrun_quota: number;
  open_quota?: number;
  medal_stock: number;
  medal_contact_name: string;
  medal_contact_phone: string;
}
