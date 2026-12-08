import type { ClassItem, Competition, FunrunStatus, Grade } from "./supabase/types";

export const FUNRUN_WA_GROUP_URL =
  "https://chat.whatsapp.com/LJfl0RvvM3fKPi3GrQR3Yb?s=cl&p=a&iam=2";

// Batas otomatis penutupan pendaftaran Fun Run (null = tidak ditutup otomatis, kontrol penuh dari panel admin)
export const FUNRUN_CLOSE_AT_ISO: string | null = null;
export const FUNRUN_CLOSE_AT_MS: number | null = FUNRUN_CLOSE_AT_ISO
  ? new Date(FUNRUN_CLOSE_AT_ISO).getTime()
  : null;
export const FUNRUN_CLOSE_LABEL = "";

export function isFunrunDeadlinePassed(nowMs: number = Date.now()): boolean {
  if (FUNRUN_CLOSE_AT_MS === null) return false;
  return nowMs >= FUNRUN_CLOSE_AT_MS;
}

export const COMPETITION_WA_GROUPS: Record<string, string> = {
  "fun-run": FUNRUN_WA_GROUP_URL,
  badminton: "https://chat.whatsapp.com/G32vRPZUkOO4xM9VpF6YvK?s=cl&p=a&iam=2",
  futsal: "https://chat.whatsapp.com/II9MbCpSYbEJPWq10Cva8m?s=cl&p=a&iam=2",
  "voli-putri": "https://chat.whatsapp.com/CBpRAU2UlRUAWtJDisoY4W?s=sw&p=a&iam=2",
  "voli-putra": "https://chat.whatsapp.com/HdDG0HQMxmoHKEE5hSZkin?s=sw&p=a&iam=2",
  "tenis-meja": "https://chat.whatsapp.com/EjCG3BmLVhOE5JnOIHcrGH?s=cl&p=a&iam=2",
  "basket-putra": "https://chat.whatsapp.com/Bqm2iSXrt7o7jgFyC1jzsh",
  "basket-putri": "https://chat.whatsapp.com/KNBL3OjMAeYHW1ubdurOeq",
};

export const MEDAL_CONTACT = {
  name: "Teh Zenisti",
  phone: "6287737049689",
  displayPhone: "+62 877-3704-9689",
  price: 13000,
};

export const MEDAL_CONTACT_STAFF = {
  name: "Ibu Eva",
  phone: "6287824912927",
  displayPhone: "+62 878-2491-2927",
  price: 13000,
};

export function isStaffFunrunStatus(status: FunrunStatus): boolean {
  return (
    status === "wali_kelas" ||
    status === "guru_mapel" ||
    status === "tu" ||
    status === "kepala_sekolah"
  );
}

export function getMedalContactForStatus(status: FunrunStatus) {
  return isStaffFunrunStatus(status) ? MEDAL_CONTACT_STAFF : MEDAL_CONTACT;
}

export const OPERATOR_CONTACT = {
  name: "Operator Website",
  phone: "6285723894370",
  displayPhone: "+62 857-2389-4370",
};

export function buildOperatorWaMessage(context?: string): string {
  const detail = context ? ` terkait ${context}` : "";
  return `Assalamualaikum Kang, saya mengalami kendala teknis di website Sorazie SMKN 1 Cianjur${detail}.`;
}

export function buildMedalWaMessage(
  fullName?: string,
  roleOrClass?: string,
  contactName: string = MEDAL_CONTACT.name
): string {
  const nama = fullName?.trim() || "(Nama peserta)";
  const asal = roleOrClass?.trim() || "(kelas/jabatan)";
  return `Assalamualaikum ${contactName}. Saya ${nama} (${asal}) ingin memesan medali funrun seharga 13.000 rupiah`;
}

export const GRADES: Grade[] = ["X", "XI", "XII"];

export const JURUSAN_LIST = [
  { code: "PS", label: "Pemasaran (PS)" },
  { code: "TJKT", label: "TJKT" },
  { code: "PPLG", label: "PPLG" },
  { code: "MPLB", label: "MPLB" },
  { code: "AKKUL", label: "AKKUL" },
] as const;

export const FUNRUN_STATUS_OPTIONS: {
  value: FunrunStatus;
  label: string;
  needsClass: boolean;
  freeMedal: boolean;
  hint: string;
}[] = [
  {
    value: "siswa",
    label: "Siswa/siswi",
    needsClass: true,
    freeMedal: false,
    hint: "Gratis tanpa medali (tetap dapat nomor undian), atau beli medali Rp13.000 (hubungi Teh Zenisti).",
  },
  {
    value: "wali_kelas",
    label: "Guru wali kelas",
    needsClass: true,
    freeMedal: false,
    hint: "Boleh ikut gratis tanpa medali, atau beli medali Rp13.000 (hubungi Ibu Eva).",
  },
  {
    value: "guru_mapel",
    label: "Guru jurusan / mata pelajaran",
    needsClass: false,
    freeMedal: false,
    hint: "Boleh ikut gratis tanpa medali, atau beli medali Rp13.000 (hubungi Ibu Eva).",
  },
  {
    value: "tu",
    label: "TU",
    needsClass: false,
    freeMedal: false,
    hint: "Boleh ikut gratis tanpa medali, atau beli medali Rp13.000 (hubungi Ibu Eva).",
  },
];

export const FUNRUN_STATUS_LABEL: Record<FunrunStatus, string> = {
  wali_kelas: "Guru wali kelas",
  guru_mapel: "Guru jurusan/mata pelajaran",
  tu: "TU",
  ketua_kelas: "Ketua kelas",
  sekretaris: "Sekretaris kelas",
  bendahara: "Bendahara kelas",
  siswa: "Siswa/siswi",
  kepala_sekolah: "Kepala Sekolah",
  panitia: "Panitia",
};

const RAW_CLASSES = [
  "X PS 1",
  "X PS 2",
  "X PS 3",
  "X PS 4",
  "X TJKT 1",
  "X TJKT 2",
  "X TJKT 3",
  "X PPLG 1",
  "X PPLG 2",
  "X PPLG 3",
  "X MPLB 1",
  "X MPLB 2",
  "X MPLB 3",
  "X MPLB 4",
  "X MPLB 5",
  "X AKKUL 1",
  "X AKKUL 2",
  "X AKKUL 3",
  "X AKKUL 4",
  "XI PS-BR 1",
  "XI PS-BR 2",
  "XI PS-BD 1",
  "XI TJKT-TK 1",
  "XI TJKT-TK 2",
  "XI TJKT-AT 1",
  "XI PPLG-RPL 1",
  "XI PPLG-RPL 2",
  "XI PPLG-RPL 3",
  "XI MPLB-MP 1",
  "XI MPLB-MP 2",
  "XI MPLB-MP 3",
  "XI MPLB-ML 1",
  "XI MPLB-ML 2",
  "XI AKKUL-AK 1",
  "XI AKKUL-AK 2",
  "XI AKKUL-AK 3",
  "XI AKKUL-PB 1",
  "XII MPLB-MP 1",
  "XII MPLB-MP 3",
  "XII MPLB-ML 2",
  "XII PS-BR 1",
  "XII PS-BR 2",
  "XII PS-BD 1",
  "XII TJKT-TK 1",
  "XII TJKT-TK 2",
  "XII TJKT-TR 1",
  "XII PPLG-RPL 1",
  "XII AKKUL-AK 2",
  "XII AKKUL-AK 3",
  "XII AKKUL-PB 1",
];

export const FALLBACK_CLASSES: ClassItem[] = RAW_CLASSES.map((name, idx) => {
  const [grade, rest] = name.split(" ");
  const jurusan = rest.split("-")[0];
  return {
    id: idx + 1,
    name,
    grade: grade as Grade,
    jurusan,
    sort: idx + 1,
  };
});

export const FALLBACK_COMPETITIONS: Competition[] = [
  {
    id: 1,
    slug: "fun-run",
    name: "Fun Run",
    kind: "individual",
    format_label: "Perorangan",
    min_members: null,
    max_members: null,
    gender_rule: "bebas",
    location: null,
    rules: [
      "Terbuka untuk seluruh guru, staf TU, dan siswa-siswi SMKN 1 Cianjur tanpa batas kuota peserta.",
      "Pada pendaftaran di website hanya tersedia dua pilihan: gratis tanpa medali (tetap dapat nomor undian) atau beli medali seharga Rp13.000.",
      "Jatah 4 medali gratis per kelas tetap diberikan oleh panitia secara langsung kepada Wali Kelas (pembagiannya diatur langsung oleh Wali Kelas).",
      "Konfirmasi pembelian medali: Siswa/siswi menghubungi Teh Zenisti (+62 877-3704-9689), sedangkan Guru & TU menghubungi Ibu Eva (+62 878-2491-2927).",
      "Peserta wajib hadir dan berkumpul tepat pukul 06.00 pagi untuk briefing dan pemanasan bersama.",
      "Setiap peserta mendapat nomor dada acak. Nomor dada wajib dipakai dan tidak boleh hilang sampai acara selesai.",
      "Setiap peserta mendapat nomor dada acak. Nomor dada wajib dipakai dan tidak boleh hilang sampai acara selesai untuk berhak ikut doorprize.",
      "Dress code: baju putih. Putra boleh bercelana pendek. Putri tidak memakai legging, berkerudung, dan memakai kaus kaki.",
    ],
    contacts: [
      { name: "Teh Zenisti (Siswa/i)", phone: "6287737049689" },
      { name: "Ibu Eva (Guru & TU)", phone: "6287824912927" },
    ],
    is_open: true,
    sort: 1,
  },
  {
    id: 2,
    slug: "basket-putra",
    name: "Basketball Putra",
    kind: "team",
    format_label: "6 sampai 9 orang putra (termasuk cadangan)",
    min_members: 6,
    max_members: 9,
    gender_rule: "putra",
    location: null,
    rules: [
      "Siswa aktif SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).",
      "Setiap angkatan per jurusan (bukan per kelas) wajib mengirimkan 1 tim putra berisi minimal 6 sampai 9 orang (termasuk cadangan).",
      "Jurusan yang tidak mengikuti akan didiskualifikasi.",
    ],
    contacts: [
      { name: "Teh Firza", phone: "6289616034665" },
      { name: "Teh Latifah", phone: "6283141275855" },
    ],
    is_open: true,
    sort: 2,
  },
  {
    id: 3,
    slug: "basket-putri",
    name: "Basketball Putri",
    kind: "team",
    format_label: "6 sampai 9 orang putri (termasuk cadangan)",
    min_members: 6,
    max_members: 9,
    gender_rule: "putri",
    location: null,
    rules: [
      "Siswi aktif SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).",
      "Setiap angkatan per jurusan (bukan per kelas) wajib mengirimkan 1 tim putri berisi minimal 6 sampai 9 orang (termasuk cadangan).",
      "Jurusan yang tidak mengikuti akan didiskualifikasi.",
    ],
    contacts: [
      { name: "Teh Firza", phone: "6289616034665" },
      { name: "Teh Latifah", phone: "6283141275855" },
    ],
    is_open: true,
    sort: 3,
  },
  {
    id: 4,
    slug: "voli-putra",
    name: "Volleyball Putra",
    kind: "team",
    format_label: "6 sampai 8 orang putra",
    min_members: 6,
    max_members: 8,
    gender_rule: "putra",
    location: null,
    rules: [
      "Siswa aktif SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).",
      "Setiap angkatan per jurusan (bukan per kelas) mengirimkan 1 tim putra berisi minimal 6 sampai 8 orang.",
      "Jurusan yang tidak mengikuti akan didiskualifikasi.",
    ],
    contacts: [
      { name: "Teh Fadilah", phone: "6281809609215" },
      { name: "Teh Kiara", phone: "6287803827400" },
    ],
    is_open: true,
    sort: 4,
  },
  {
    id: 5,
    slug: "voli-putri",
    name: "Volleyball Putri",
    kind: "team",
    format_label: "6 sampai 8 orang putri",
    min_members: 6,
    max_members: 8,
    gender_rule: "putri",
    location: null,
    rules: [
      "Siswi aktif SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).",
      "Setiap angkatan per jurusan (bukan per kelas) mengirimkan 1 tim putri berisi minimal 6 sampai 8 orang.",
      "Jurusan yang tidak mengikuti akan didiskualifikasi.",
    ],
    contacts: [
      { name: "Teh Fadilah", phone: "6281809609215" },
      { name: "Teh Kiara", phone: "6287803827400" },
    ],
    is_open: true,
    sort: 5,
  },
  {
    id: 6,
    slug: "futsal",
    name: "Futsal Tournament Putra",
    kind: "team",
    format_label: "8 sampai 9 orang putra",
    min_members: 8,
    max_members: 9,
    gender_rule: "putra",
    location: null,
    rules: [
      "Siswa SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).",
      "Setiap angkatan jurusan wajib mengirimkan 8 sampai 9 orang putra (termasuk kiper dan cadangan).",
      "Jurusan yang tidak mengikuti akan didiskualifikasi.",
    ],
    contacts: [
      { name: "Teh Aura Septiani", phone: "6289507434519" },
      { name: "Teh Ghiyas", phone: "6287881572755" },
    ],
    is_open: true,
    sort: 6,
  },
  {
    id: 7,
    slug: "tenis-meja",
    name: "Lomba Tenis Meja",
    kind: "team",
    format_label: "Ganda campuran",
    min_members: 2,
    max_members: 2,
    gender_rule: "campuran",
    location: null,
    rules: [
      "Siswa SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).",
      "Setiap angkatan jurusan wajib mengirimkan 1 orang putra dan 1 orang putri (ganda campuran).",
      "Jurusan yang tidak mengikuti akan didiskualifikasi.",
    ],
    contacts: [
      { name: "Teh Julfa", phone: "6285320426183" },
      { name: "Kang Denis", phone: "6287787790785" },
    ],
    is_open: true,
    sort: 7,
  },
  {
    id: 8,
    slug: "badminton",
    name: "Lomba Badminton",
    kind: "team",
    format_label: "Ganda campuran",
    min_members: 2,
    max_members: 2,
    gender_rule: "campuran",
    location: "GOR",
    rules: [
      "Merupakan siswa-siswi SMKN 1 Cianjur.",
      "Setiap angkatan per jurusan wajib mengirimkan 2 orang perwakilan tim ganda campuran (putra dan putri).",
      "Pendaftaran dibuka dari tanggal 2 sampai 5 Desember 2026.",
      "Wajib membawa raket masing-masing.",
      "Jurusan yang tidak mengikuti akan didiskualifikasi.",
    ],
    contacts: [
      { name: "Teh Nacila", phone: "6287751438465" },
      { name: "Teh Nazwa", phone: "6285798732005" },
    ],
    is_open: true,
    sort: 8,
  },
];

export function formatBibNumber(n: number, customBib?: string | null): string {
  if (customBib && customBib.trim().length > 0) return customBib.trim();
  return String(n).padStart(3, "0");
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("62")) {
    const rest = digits.slice(2);
    if (rest.length >= 10) {
      return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
    }
    return `+62 ${rest}`;
  }
  return phone;
}

export function buildTeamShareWaUrl(params: {
  competitionName: string;
  teamLabel: string;
  code: string;
  groupUrl: string;
}): string {
  const text = `Halo tim ${params.teamLabel}! Tim kita sudah terdaftar di ${params.competitionName} Sorazie SMKN 1 Cianjur (Kode: ${params.code}). Yuk gabung grup WhatsApp resmi lombanya di sini: ${params.groupUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildWaUrl(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${normalized}${query}`;
}
