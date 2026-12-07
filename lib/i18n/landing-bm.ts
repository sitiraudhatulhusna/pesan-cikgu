export type Role = "parent" | "teacher" | "admin";

export const bm = {
  // header / common
  appName: "Pesan Cikgu",
  navFeatures: "Ciri-ciri",
  navHow: "Cara ia berfungsi",
  navWho: "Untuk siapa",
  login: "Log masuk",
  register: "Daftar percuma",
  enterPortal: "Masuk portal",
  logout: "Log keluar",
  language: "Bahasa",
  parent: "Ibu bapa",
  teacher: "Cikgu",
  admin: "Admin sekolah",
  loading: "Sedang memuat...",
  back: "Kembali",
  close: "Tutup",

  // hero
  heroBadge: "Untuk sekolah rendah di Malaysia",
  heroTitle: "Semua pesanan cikgu, dalam satu tempat.",
  heroText:
    "Kerja rumah, borang kebenaran, yuran dan aktiviti anak tersusun ikut tarikh akhir. Tiada lagi mesej tenggelam dalam group WhatsApp atau slip kertas hilang dalam beg.",
  heroCtaParent: "Daftar sebagai ibu bapa",
  heroCtaTeacher: "Daftar sebagai cikgu",
  heroNote: "Percuma untuk ibu bapa · Ada dalam BM & English",
  heroGreeting: "Selamat petang, Puan Aminah",
  heroGreetingSub: "Abu ada 3 perkara minggu ini",
  heroChecklistTitle: "Beg sekolah untuk esok",
  heroCheckItem1: "Buku latihan",
  heroCheckItem2: "Baju sukan",
  heroCheckItem3: "Botol air",
  heroCard1Title: "Lembaran kerja Matematik",
  heroCard1Due: "Hari ini 9:00 mlm",
  heroCard2Title: "Borang lawatan Zoo Negara",
  heroCard2Due: "Rabu, 2 Dis",
  heroFloat1: "Pesanan baharu untuk Abu",
  heroFloat2: "26/32 ibu bapa dah baca",

  // problems
  problemsTitle: "Kenapa Pesan Cikgu?",
  problemsSub: "Tiga masalah biasa setiap ibu bapa sekolah rendah",
  problem1Title: "Mesej penting tenggelam",
  problem1Text:
    "50 mesej group kelas sehari. Pesanan cikgu hilang di antara gambar makan dan stiker.",
  problem2Title: "Slip kertas hilang",
  problem2Text:
    "Borang lawatan dan slip yuran crumple dalam beg sekolah, dijumpai selepas tarikh tutup.",
  problem3Title: "Terlupa tarikh & barang",
  problem3Text:
    "Baju sukan esok? Wang kutipan? Senarai barang untuk renjing? Semua dalam kepala cikgu sahaja.",

  // features
  featuresTitle: "Ciri-ciri",
  featuresSub: "Semua yang keluarga dan cikgu perlukan, satu aplikasi",
  feature1Title: "Pesanan berkategori",
  feature1Text: "Kerja rumah, yuran, aktiviti dan borang — dipisah dan jelas.",
  feature2Title: "Papan tarikh akhir",
  feature2Text:
    "Hari ini, minggu ini, akan datang. Nampak terus apa yang paling genting.",
  feature3Title: "Paparan kalendar",
  feature3Text:
    "Segerakkan ke Google Calendar atau Apple Calendar keluarga anda.",
  feature4Title: "Peringatan automatik",
  feature4Text: "Dapat pesanan 3 hari dan 1 hari sebelum setiap tarikh akhir.",
  feature5Title: "Jejak bacaan",
  feature5Text:
    "Cikgu nampak siapa dah baca — tiada lagi 'saya tak dapat mesej'.",
  feature6Title: "Borang kebenaran digital",
  feature6Text: "Tandakan setuju atau tidak, terus dari telefon.",
  feature7Title: "Carian & arkib",
  feature7Text: "Cari pesanan lama ikut kategori, kelas atau tarikh.",
  feature8Title: "Sasaran tepat",
  feature8Text: "Pesan masuk ikut anak anda — bukan kelas orang lain.",

  // how it works
  howTitle: "Cara ia berfungsi",
  howSub: "Empat langkah, dari pesanan cikgu sampai beg sekolah siap",
  howStep1: "Cikgu hantar pesanan",
  howStep1Text: "Pilih kategori, kelas dan tarikh akhir. Ambil 30 saat.",
  howStep2: "Ibu bapa dapat notifikasi",
  howStep2Text: "Pesan masuk ikut anak, dengan tarikh akhir yang jelas.",
  howStep3: "Tick sambil kemas beg",
  howStep3Text:
    "Senarai 8 malam, ingatan 6:30 pagi. Tick barang sambil anak kemas beg sekolah.",
  howStep4: "Cikgu nampak hasilnya",
  howStep4Text: "26/32 ibu bapa dah baca. Siapa belum, cikgu tahu.",
  roleParent: "ibu bapa",
  roleTeacher: "cikgu",
  roleBoth: "semua",

  // for whom
  whoTitle: "Untuk siapa",
  whoSub: "Satu platform, tiga jenis pengguna",
  whoParentTitle: "Ibu bapa",
  whoParentText: "Ikuti pesanan sekolah untuk anak-anak anda",
  whoParent1: "Semua pesanan ikut anak, susun ikut tarikh akhir",
  whoParent2: "Peringatan automatik sebelum tarikh akhir",
  whoParent3: "Borang kebenaran digital, tick terus",
  whoParent4: "Percuma, ada dalam BM & English",
  whoTeacherTitle: "Cikgu",
  whoTeacherText: "Hantar pesanan dan jejak siapa dah baca",
  whoTeacher1: "Hantar ke satu kelas atau banyak kelas",
  whoTeacher2: "Nampak siapa dah baca setiap pesanan",
  whoTeacher3: "Kategori: kerja rumah, yuran, aktiviti, borang",
  whoTeacher4: "Kurang telefon, lebih fokus mengajar",
  whoAdminTitle: "Admin sekolah",
  whoAdminText: "Urus guru, kelas dan pengumuman sekolah",
  whoAdmin1: "Sahkan akaun guru dengan e-mel rasmi",
  whoAdmin2: "Urus senarai kelas dan murid",
  whoAdmin3: "Pengumuman ke seluruh sekolah",
  whoAdmin4: "Laporan jangkauan ibu bapa",
  whoLogin: "Log masuk",

  // CTA + footer
  ctaTitle: "Jom mulakan minggu ni.",
  ctaText: "Daftar percuma, cuba dengan kelas anda hari ini.",
  footerRights: "© 2026 Pesan Cikgu · Prototype hackathon",

  // auth modal
  authStepOf: (step: number, total: number) =>
    `Langkah ${step} daripada ${total}`,
  authRoleTitle: "Saya daftar sebagai...",
  authRoleParentText: "Ikuti pesanan sekolah untuk anak-anak anda",
  authRoleTeacherText: "Hantar pesanan dan jejak siapa dah baca",
  authSignupParentTitle: "Daftar ibu bapa",
  authSignupTeacherTitle: "Daftar cikgu",
  authLoginTitle: "Log masuk",
  authLoginRoleTitle: "Log masuk sebagai...",
  authAdminLink: "Admin sekolah",
  authDemoFill: "Isi data contoh",
  fullName: "Nama penuh",
  mobileNumber: "Nombor telefon (mobile)",
  email: "E-mel",
  emailHintOtp: "Kod pengesahan akan dihantar ke e-mel ini",
  emailHintSchool: "Guna e-mel rasmi KPM (@moe-dl.edu.my).",
  errorTeacherEmail: "Hanya e-mel rasmi KPM (@moe-dl.edu.my) boleh didaftarkan sebagai cikgu.",
  emailHintPassword: "E-mel anda untuk log masuk",
  childLinkCode: "Kod pautan anak",
  addChild: "Tambah",
  childCodeHint: "Kod ada dalam surat sekolah atau daripada guru kelas",
  pdpaConsent:
    "Saya bersetuju data saya diproses mengikut Akta Perlindungan Data Peribadi (PDPA) 2010.",
  classTeacherLabel: "Saya guru kelas",
  classTeacherHelper: "Akaun cikgu akan disahkan oleh admin sekolah sebelum boleh log masuk. Peranan guru kelas dan subjek ditetapkan selepas log masuk, di Tugasan Mengajar.",
  schoolCode: "Kod sekolah",
  sendOtp: "Hantar kod pengesahan",
  otpTitle: "Semak e-mel anda",
  otpText: (email: string) => `Kami telah hantar kod 6 digit ke e-mel ${email}.`,
  otpResendIn: (s: number) => `Hantar semula dalam 0:${String(s).padStart(2, "0")}`,
  otpResend: "Hantar semula kod",
  otpResentToast: "Kod baharu telah dihantar",
  otpDemoFill: "Isi kod demo",
  otpVerify: "Sahkan & daftar",
  otpVerifyLogin: "Sahkan & log masuk",
  password: "Kata laluan",
  confirmPassword: "Sahkan kata laluan",
  showPassword: "Tunjuk kata laluan",
  hidePassword: "Sembunyikan kata laluan",
  setPasswordTitle: "Set kata laluan baharu",
  setPasswordText: "Kod anda disahkan. Sila tetapkan kata laluan baharu untuk akaun anda.",
  newPassword: "Kata laluan baharu",
  confirmNewPassword: "Sahkan kata laluan baharu",
  savePassword: "Simpan kata laluan & log masuk",
  forgotPassword: "Lupa kata laluan?",
  forgotTitle: "Set semula kata laluan",
  forgotText: "Masukkan e-mel anda dan kami akan hantar kod 6 digit untuk set semula kata laluan.",
  sendResetCode: "Hantar kod set semula",
  backToLogin: "Kembali ke log masuk",
  errorPasswordLength: "Kata laluan mesti sekurang-kurangnya 8 aksara.",
  errorPasswordMismatch: "Kata laluan tidak sepadan.",
  otpConfirmEmailText:
    "Kami telah hantar kod 6 digit untuk mengesahkan e-mel anda.",
  otpRecoveryText: "Kami telah hantar kod 6 digit untuk set semula kata laluan anda.",
  errorName: "Nama mesti lebih daripada 2 aksara.",
  errorEmail: "Masukkan e-mel yang sah.",
  errorPhone: "Nombor telefon mesti sekurang-kurangnya 9 digit.",
  errorChild: "Tambah sekurang-kurangnya satu kod pautan anak.",
  errorSchoolCode: "Kod tidak dijumpai. Minta kod daripada guru kelas.",
  errorConsent: "Sila tick persetujuan PDPA.",
  errorDuplicate: (email: string) =>
    `E-mel ${email} sudah didaftarkan sebagai ibu bapa.`,
  errorDuplicateTeacher: (email: string) =>
    `E-mel ${email} sudah didaftarkan sebagai cikgu.`,
  haveAccount: "Dah ada akaun?",
  noAccount: "Belum ada akaun?",
  otpErrorWrong: "Kod salah. Cuba lagi.",
  otpErrorExpired:
    "Kod sudah tamat tempoh. Klik 'Hantar semula kod' untuk kod baharu.",
  otpErrorMaxAttempts:
    "Terlalu banyak percubaan. Klik 'Hantar semula kod' untuk kod baharu.",
  successTitle: (name: string) => `Selamat datang, ${name}!`,
  successText: "Akaun anda berjaya didaftar.",
  successParentBtn: "Masuk portal ibu bapa →",
  successTeacherBtn: "Masuk portal cikgu →",
  successAdminBtn: "Masuk portal admin →",
  loginNotFound: "Akaun tidak dijumpai",
  loginNotFoundText: (role: string) =>
    `Tiada akaun ${role} dengan e-mel ini. Daftar dahulu.`,
  loginAdminNotFound: "Akaun admin tidak dijumpai. Hubungi pentadbir sistem.",
  loginNotAdmin: "Akaun ini bukan akaun admin sekolah.",
  loginDemo: "Log masuk demo",
  schoolVerified: "✓ SK Taman Ceria, Kuala Lumpur",
  childChip: (name: string, cls: string) => `${name} · ${cls}`,
  teacherChip: () => "Guru kelas · SK Taman Ceria",
  teacherChipPlain: () => "Cikgu · SK Taman Ceria",


  // portals (placeholders)
  portalParent: "Portal ibu bapa: dalam pembinaan",
  portalTeacher: "Portal cikgu: dalam pembinaan",
  portalAdmin: "Portal admin: dalam pembinaan",
  portalLoggedIn: "Log masuk sebagai",
  backHome: "Ke laman utama",
};

export type Dict = {
  [K in keyof typeof bm]: (typeof bm)[K] extends (...a: infer A) => infer R
    ? (...a: A) => R
    : string;
};
