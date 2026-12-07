"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Language = "ms" | "en";

const translations = {
  ms: {
    appName: "Pesan Cikgu",
    parentPortal: "Portal Ibu Bapa",
    teacherPortal: "Portal Guru",
    adminPortal: "Portal Pentadbir",

    dashboard: "Papan Pemuka",
    welcome: "Selamat Datang ke Pesan Cikgu",
    parentDashboard: "Papan Pemuka Ibu Bapa",
    teacherDashboard: "Papan Pemuka Guru",
    adminDashboard: "Papan Pemuka Pentadbir",

    children: "Anak Saya",
    schoolBag: "Beg Sekolah Esok",
    messages: "Pesanan Sekolah",
    calendar: "Kalendar",
    consent: "Borang Kebenaran",

    classes: "Kelas",
    students: "Murid",
    announcements: "Pengumuman",
    profile: "Profil Saya",
    settings: "Tetapan",
    logout: "Log Keluar",

    // Admin portal
    adminWeek: 'Minggu',
    adminSchoolDashboard: 'Papan pemuka sekolah',
    adminSchoolNotice: '+ Notis seluruh sekolah',
    adminReadRate: 'Purata kadar bacaan',
    adminNoMessages: 'Belum ada pesanan',
    adminAvgAll: 'Purata semua kelas',
    adminParentsRegistered: 'Ibu bapa berdaftar',
    adminParentsUnit: 'ibu bapa',
    adminStudentsUnit: 'murid · melalui kod kelas',
    adminNotJoined: 'akaun belum sertai kelas',
    adminForms: 'Borang ditandatangani',
    adminNoForms: 'Belum ada borang bulan ini',
    adminThisMonth: 'Bulan ini',
    adminWeekMessages: 'Pesanan minggu ini',
    adminWeekNote: 'Kelas + seluruh sekolah',
    adminByClass: 'Kadar bacaan ikut kelas',
    adminAll: 'Semua',
    adminYears13: 'Tahun 1–3',
    adminYears46: 'Tahun 4–6',
    adminNoClasses: 'Belum ada kelas.',
    adminNoClassesRange: 'Tiada kelas dalam julat tahun ini.',
    adminLegendOk: '75% dan ke atas',
    adminLegendLow: 'Bawah 75%: perlu perhatian',
    adminNeedsAttention: 'Perlu perhatian',
    adminAttentionEmpty: 'Tiada kelas di bawah 75%. Kerja bagus!',
    adminRemind: 'Ingatkan guru',
    adminReminded: 'Dihantar',
    adminReminderSent: 'Ingatan dihantar kepada',
    adminReminderFail: 'Gagal:',
    adminLatestNotices: 'Notis terkini',
    adminNoNotices: 'Belum ada notis sekolah.',
    adminReadPct: 'dibaca',
    adminKelasTitle: 'Kelas & akaun',
    adminSearchPh: 'Cari kelas atau guru',
    adminAddAccount: '+ Tambah akaun',
    adminColClass: 'KELAS',
    adminColTeacher: 'GURU KELAS',
    adminColStudents: 'MURID',
    adminColParents: 'IBU BAPA BERDAFTAR',
    adminColRate: 'KADAR BACAAN',
    adminNotMatching: 'Tiada kelas sepadan.',
    adminParentsInClass: 'ibu bapa dalam kelas',
    adminInvites: 'Jemputan',
    adminNoInvites: 'Belum ada jemputan.',
    adminWaiting: 'Menunggu',
    adminRegistered: 'Sudah daftar',
    adminCopyInvite: 'Salin pautan jemputan',
    adminInviteCopied: 'Pautan jemputan disalin',
    adminInviteSaved: 'Jemputan disimpan',
    adminRole: 'Peranan',
    adminRoleTeacher: 'Cikgu',
    adminRoleParent: 'Ibu bapa',
    adminEmail: 'E-mel',
    adminClass: 'Kelas (pilihan)',
    adminNone: '— Tiada —',
    adminSave: 'Simpan',
    adminCancel: 'Batal',
    adminNotisTitle: 'Notis seluruh sekolah',
    adminAudience: 'Akan dihantar kepada',
    adminParents: 'ibu bapa dan',
    adminTeachers: 'guru',
    adminNoticeType: 'Jenis notis',
    adminFieldTitle: 'Tajuk',
    adminFieldMessage: 'Mesej',
    adminFieldStart: 'Tarikh mula',
    adminFieldEnd: 'Tarikh tamat',
    adminFieldEndHint: '(pilihan — untuk acara berbilang hari seperti cuti)',
    adminErrStart: 'Sila pilih tarikh notis.',
    adminErrEnd: 'Tarikh tamat mesti sama atau selepas tarikh mula.',
    adminErrSend: 'Notis tak dapat dihantar. Cuba lagi.',
    adminEmergencyNote: 'Notis kecemasan dipin di atas senarai pesanan setiap ibu bapa dengan label merah.',
    adminSend: 'Hantar kepada seluruh sekolah',
    adminSending: 'Menghantar…',
    adminSentList: 'Notis dihantar',
    adminSentEmpty: 'Notis yang anda hantar akan muncul di sini.',
    adminSentOn: 'dihantar',
    adminViewDash: 'Lihat papan pemuka',
    adminWriteAnother: 'Tulis notis lain',
    adminSuccessBody: 'kini dipaparkan dalam senarai pesanan setiap ibu bapa dan di Notis terkini.',

    registeredChildren: "Anak Berdaftar",
    registeredChildrenDesc: "Maklumat akan dimuatkan",

    unreadMessages: "Pesanan Belum Dibaca",
    unreadMessagesDesc: "Menunggu sambungan data",

    consentForms: "Borang Kebenaran",
    consentStatus: "Status permohonan",

    schoolActivities: "Aktiviti Sekolah",
    upcomingActivities: "Aktiviti Akan Datang",
    schoolMessages: "Pesanan Sekolah",
    latest: "Terkini",

    noMessages: "Belum ada pesanan dipaparkan",
    schoolMessagesHint: "Pesanan daripada pihak sekolah akan muncul di sini.",

    noActivities: "Tiada aktiviti dipaparkan",
    upcomingActivitiesHint: "Jadual aktiviti sekolah akan dipaparkan di sini.",

    noData: "Tiada maklumat buat masa ini.",

    dashboardDescription:
      "Pantau pesanan sekolah dan aktiviti anak anda di sini.",

    tomorrowBag: "Persediaan Beg Sekolah",
    bagDescription:
      "Semak keperluan anak anda sebelum ke sekolah.",
    goToSchoolBag: "Pergi ke Beg Sekolah Esok",

    language: "Bahasa",
    malay: "Bahasa Melayu",
    english: "English",

    save: "Simpan",
    cancel: "Batal",
    search: "Cari",
    loading: "Sedang memuatkan...",

    login: "Log Masuk",
    email: "E-mel",
    password: "Kata Laluan",
    submit: "Hantar",

    childSection: "ANAK SAYA",
    sampleChildProfile: "Contoh profil anak",

    // Children page
    childProfile: "Profil Anak",
    schoolingInfo: "Maklumat Persekolahan",
    schoolName: "Nama sekolah",
    notLinked: "Belum dihubungkan",
    className: "Kelas",
    year: "Tahun",
    classTeacher: "Guru kelas",
    unavailable: "Belum tersedia",
    additionalInfo: "Maklumat Tambahan",
    attendanceDevelopment: "Maklumat kehadiran dan perkembangan anak akan dipaparkan di sini.",

    // School bag page
    requirementsList: "Senarai Keperluan",
    noItemsFromTeacher: "Belum ada senarai barang daripada guru.",
    homework: "Kerja Sekolah",
    noTasks: "Tiada tugasan dipaparkan buat masa ini.",
    teacherNotes: "Nota Daripada Guru",
    preparationNotes: "Pesanan persediaan daripada guru akan dipaparkan di sini.",

    // Messages page
    allMessages: "Semua Pesanan",
    messageCount: "Jumlah pesanan",
    unread: "Belum Dibaca",
    newMessages: "Pesanan baharu",
    read: "Sudah Dibaca",
    messagesRead: "Pesanan dibaca",
    inbox: "Kotak Masuk",
    noSchoolMessages: "Belum ada pesanan daripada pihak sekolah.",

    // Category labels (badges) — shared by parent + teacher portals
    catAll: "Semua",
    statusIncomplete: "Belum lengkap",
    catAnnouncement: "Pengumuman",
    catHomework: "Kerja rumah",
    catEvent: "Acara",
    catPayment: "Bayaran",
    catConsent: "Borang kebenaran",

    // Teacher portal
    tPortal: "Portal cikgu",
    tDashboard: "Papan pemuka",
    tMyPosts: "Pesanan saya",
    tMyPostsSub: "Urus semua pesanan yang anda hantar kepada ibu bapa: semak siapa yang sudah baca, cari pesanan dan tapis ikut kategori atau status.",
    tCreate: "Cipta pesanan",
    tMyClass: "Kelas & murid",
    tAssignments: "Tugasan mengajar",
    tAssignmentsIntro: "Kemaskini peranan guru kelas dan subjek-subjek yang anda ajar untuk sesi persekolahan semasa. Perubahan tidak memadam rekod tahun-tahun sebelumnya.",
    tAssignmentsYearLabel: "Tahun persekolahan semasa:",
    tAssignmentsNoYear: "Tahun persekolahan belum ditetapkan. Sila hubungi pentadbir sekolah.",
    tAssignmentsClassTeacherTitle: "Guru kelas",
    tAssignmentsClassTeacherText: "Guru kelas menghantar pesanan am kepada semua ibu bapa dalam kelas tersebut. Jika anda bukan guru kelas, teruskan menambah subjek di bawah.",
    tAssignmentsIAmClassTeacher: "Saya guru kelas",
    tAssignmentsPickClass: "Kelas yang ditugaskan",
    tAssignmentsChooseClass: "— Pilih kelas —",
    tAssignmentsCurrentHomeroom: "Kelas semasa:",
    tAssignmentsSubjectsTitle: "Subjek yang diajar",
    tAssignmentsSubjectsText: "Pilih subjek dan kelas yang anda ajar. Ibu bapa menerima pesanan subjek berdasarkan tugasan ini.",
    tAssignmentsNoSubjects: "Belum ada subjek ditugaskan. Tambahkan subjek pertama anda di bawah.",
    tAssignmentsSubjectCol: "SUBJEK",
    tAssignmentsClassesCol: "KELAS DITUGASKAN",
    tAssignmentsAddSubject: "Tambah subjek",
    tAssignmentsChooseSubject: "— Pilih subjek —",
    tAssignmentsPickSubject: "Sila pilih subjek.",
    tAssignmentsPickClasses: "Sila pilih sekurang-kurangnya satu kelas.",
    tAssignmentsRemoveClass: "Buang kelas",
    tAssignmentsAddButton: "Tambah tugasan",
    tAssignmentsSave: "Simpan",
    tAssignmentsSaved: "Tugasan disimpan.",
    tClassCard: "KELAS SAYA",
    tStudents: "murid",
    tRegisteredParents: "ibu bapa berdaftar",
    tTotalPosts: "Jumlah pesanan:",
    tSearchPosts: "Cari pesanan",
    tRead: "dibaca",
    tRemind: "Ingatkan {n} ibu bapa",
    tReminderSent: "Peringatan dihantar",
    tAllRead: "Semua dah baca",
    tEditTooltip: "Edit",
    tDeleteTooltip: "Padam",
    tEditAria: "Edit pesanan",
    tDeleteAria: "Padam pesanan",
    tDeleteTitle: "Padam pesanan ini?",
    tDeleteText: "Ibu bapa tidak akan melihatnya lagi.",
    tDeleteImpact: "{n} ibu bapa sudah membaca",
    tDeleteForms: "{n} borang telah dijawab",
    tCancel: "Batal",
    tYesDelete: "Ya, padam",
    tDeleting: "Memadam…",
    tDeletedToast: "Pesanan dipadam",
    tUpdatedToast: "Pesanan dikemas kini",
    tSendToClass: "Hantar kepada kelas",
    tSendToSubjectClass: "Hantar pesanan subjek",
    tMessageType: "Jenis pesanan",
    tKindClass: "Pesanan Guru Kelas",
    tKindSubject: "Pesanan Guru Subjek",
    tKindClassPick: "Kelas (guru kelas)",
    tKindSubjectPick: "Subjek",
    tKindSubjectClassPick: "Kelas bagi subjek ini",
    tSending: "Menghantar…",
    tSaveChanges: "Simpan perubahan",
    tSaving: "Menyimpan…",
    tEditPost: "Edit pesanan",
    tCategory: "Kategori",
    tPriority: "Keutamaan",
    tTitle: "Tajuk",
    tMessage: "Mesej",
    tDeadline: "Tarikh akhir (untuk Beg untuk esok)",
    tChecklist: "Senarai semak (satu baris satu item)",
    tRequiresConsent: "Perlukan borang kebenaran (tandatangan ibu bapa)",
    tConsentLocked: "Borang kebenaran ini sudah dijawab ibu bapa — ia tidak boleh ditarik balik.",
    tNoClassWarning: "Anda bukan guru kelas mana-mana kelas lagi — pesanan tidak boleh dihantar.",
    tEditHint: "Ibu bapa yang sudah membaca akan nampak tanda \"DIKEMAS KINI\".",
    tBackToPosts: "Kembali ke Pesanan Saya",
    tLoading: "Memuatkan…",
    tNoResults: "Tiada pesanan sepadan. Cuba perkataan lain.",
    tNewSent: "Baru dihantar",
    tWeekly: "Ulang mingguan",
    tPriorityHigh: "Penting",
    tPriorityUrgent: "Segera",
    tApprove: "benarkan",
    tDeny: "tidak benarkan",
    tPending: "belum jawab",
    tConsentAnswers: "Jawapan borang kebenaran",
    tClassLabel: "Kelas",
    tNoClass: "Tiada kelas",
    tPesanCikgu: "Pesan Cikgu",
    tNotFoundMsg: "Pesanan tidak dijumpai.",
    tNotFoundDeleted: "Pesanan tidak dijumpai atau sudah dipadam.",
    tNotAllowed: "Anda tidak dibenarkan mengedit pesanan ini.",
    tClassTeacherOf: "Guru kelas",
    tHeroGreat: "Kelas {cls} sedang cemerlang minggu ini!",
    tHeroRemind: "Jom ingatkan ibu bapa yang belum baca",
    tAvgRead: "purata dibaca",
    tActivePosts: "pesanan aktif",
    tUnreadParents: "belum baca",
    tNeedsAction: "Perlu tindakan",
    tNoNeedsAction: "Tiada ibu bapa yang belum membaca pesanan. Syabas!",
    tParentsHaventRead: "{n} ibu bapa belum baca",
    tReminderSentTo: "Peringatan dihantar kepada {n} ibu bapa",
    tWeek: "Minggu ini",
    tFormsSigned: "Borang ditandatangani",
    tBagReady: "Beg siap sebelum 9 mlm",
    tRemindersSent: "Peringatan automatik dihantar",
    tRemindOne: "Ingatkan 1 ibu bapa",
    tRemindMany: "Ingatkan {n} ibu bapa",
    tStudentsOne: "1 murid",
    tStudentsMany: "{n} murid",
    tDashboardDate: "Isnin, 30 November 2026",
    tMyClassIs: "Kelas & murid: {cls}",
    tRegisteredParentsStat: "ibu bapa berdaftar",
    tUnregistered: "belum daftar",
    tClassesAndCodes: "Kelas & kod penyertaan",
    tCreateClass: "+ Cipta kelas",
    tNoClasses: "Anda belum cipta kelas mana-mana. Tekan \"+ Cipta kelas\" untuk mula.",
    tClassCodeLabel: "KOD KELAS",
    tCopyCode: "Salin kod",
    tCopied: "✓ Disalin",
    tNewClassCreated: "✓ Kelas baharu dicipta — kongsi kod di atas bersama ibu bapa.",
    tClassCreatedMsg: "Kelas {name} dicipta! Kod:",
    tClassNameLabel: "Nama kelas",
    tClassNamePh: "cth. 3 Amanah",
    tLevel: "Tahap (Tahun)",
    tYear: "Tahun {n}",
    tCreating: "Mencipta…",
    tCreateBtn: "Cipta",
    tStudentsCol: "MURID",
    tParentsCol: "IBU BAPA / PENJAGA",
    tAccountCol: "AKAUN",
    tReadsWeekCol: "DIBACA MINGGU INI",
    tRegistered: "Berdaftar",
    tNotRegistered: "Belum daftar",
    tSendLinkCode: "Hantar kod pautan",
    tCodeSent: "Kod dihantar",
    tLinkSentTo: "Kod pautan dihantar kepada {name}",
    tShowing: "Memaparkan {shown} daripada {total} murid",
    tLoginRequired: "Sila log masuk.",

    // Calendar page
    activitySchedule: "Jadual Aktiviti",
    noScheduledActivities: "Tiada aktiviti dijadualkan buat masa ini.",
    importantDates: "Tarikh Penting",
    importantDatesInfo: "Tarikh penting sekolah akan dipaparkan di sini.",
    calendarAnnouncements: "Pengumuman Kalendar",
    scheduleAnnouncements: "Pengumuman berkaitan jadual sekolah akan dipaparkan di sini.",
    calAllChildren: "Semua anak",
    calToday: "Hari ini",
    calLegendSchool: "Notis sekolah",
    calLegendClass: "Pesanan kelas",
    calLegendHomework: "Kerja rumah",
    calLegendEvent: "Acara",
    calLegendPayment: "Bayaran",
    calLegendConsent: "Borang kebenaran",
    calLoading: "Memuatkan kalendar…",
    calEmpty: "Tiada perkara dijadualkan untuk bulan ini.",
    calErrorLoad: "Gagal memuatkan kalendar. Sila cuba lagi.",
    calDetailClass: "Kelas",
    calDetailSchool: "Seluruh sekolah",
    calDetailSender: "Daripada",
    calDetailDate: "Tarikh",
    calOpenMessages: "Buka dalam Pesanan",
    calAnswerForm: "Jawab borang",
    calUntil: "hingga",
        calDueLabel: "tarikh akhir",
    calDayMon: "Isnin",
    calDayTue: "Selasa",
    calDayWed: "Rabu",
    calDayThu: "Khamis",
    calDayFri: "Jumaat",
    calDaySat: "Sabtu",
    calDaySun: "Ahad",
    calMonthJan: "Januari",
    calMonthFeb: "Februari",
    calMonthMar: "Mac",
    calMonthApr: "April",
    calMonthMay: "Mei",
    calMonthJun: "Jun",
    calMonthJul: "Julai",
    calMonthAug: "Ogos",
    calMonthSep: "September",
    calMonthOct: "Oktober",
    calMonthNov: "November",
    calMonthDec: "Disember",

    // Consent page
    pendingAction: "Menunggu Tindakan",
    formsNotAnswered: "Borang belum dijawab",
    approved: "Diluluskan",
    formsAgreed: "Borang dipersetujui",
    notAgreed: "Tidak Dipersetujui",
    formsNotAgreed: "Borang tidak dipersetujui",
    formsList: "Senarai Borang",
    noConsentForms: "Belum ada borang kebenaran daripada pihak sekolah.",

    // Children page subtitle
    childrenSubtitle: "Lihat profil dan maklumat persekolahan anak anda.",
    // Bag page subtitle
    bagSubtitle: "Bantu anak membuat persediaan sebelum ke sekolah.",
    // Messages page subtitle
    messagesSubtitle: "Semua pengumuman dan pesanan daripada pihak sekolah.",
    // Calendar page subtitle
    calendarSubtitle: "Semak jadual dan aktiviti persekolahan anak anda.",
    // Consent page subtitle
    consentSubtitle: "Semak dan urus borang kebenaran aktiviti anak anda.",
  },

  en: {
    appName: "Pesan Cikgu",
    parentPortal: "Parent Portal",
    teacherPortal: "Teacher Portal",
    adminPortal: "Admin Portal",

    dashboard: "Dashboard",
    welcome: "Welcome to Pesan Cikgu",
    parentDashboard: "Parent Dashboard",
    teacherDashboard: "Teacher Dashboard",
    adminDashboard: "Admin Dashboard",

    children: "My Children",
    schoolBag: "Tomorrow's School Bag",
    messages: "School Messages",
    calendar: "Calendar",
    consent: "Consent Forms",

    classes: "Classes",
    students: "Students",
    announcements: "Announcements",
    profile: "My Profile",
    settings: "Settings",
    logout: "Log Out",

    // Admin portal
    adminWeek: 'Week',
    adminSchoolDashboard: 'School dashboard',
    adminSchoolNotice: '+ School-wide notice',
    adminReadRate: 'Average reading rate',
    adminNoMessages: 'No messages yet',
    adminAvgAll: 'Average across classes',
    adminParentsRegistered: 'Registered parents',
    adminParentsUnit: 'parents',
    adminStudentsUnit: 'students · via class code',
    adminNotJoined: 'accounts have not joined a class',
    adminForms: 'Consent forms signed',
    adminNoForms: 'No forms this month',
    adminThisMonth: 'This month',
    adminWeekMessages: 'Messages this week',
    adminWeekNote: 'Class + school-wide',
    adminByClass: 'Reading rate by class',
    adminAll: 'All',
    adminYears13: 'Year 1–3',
    adminYears46: 'Year 4–6',
    adminNoClasses: 'No classes yet.',
    adminNoClassesRange: 'No classes in this year range.',
    adminLegendOk: '75% and above',
    adminLegendLow: 'Below 75%: needs attention',
    adminNeedsAttention: 'Needs attention',
    adminAttentionEmpty: 'No classes below 75%. Great job!',
    adminRemind: 'Remind teacher',
    adminReminded: 'Sent',
    adminReminderSent: 'Reminder sent to',
    adminReminderFail: 'Failed:',
    adminLatestNotices: 'Latest notices',
    adminNoNotices: 'No school notices yet.',
    adminReadPct: 'read',
    adminKelasTitle: 'Classes & accounts',
    adminSearchPh: 'Search class or teacher',
    adminAddAccount: '+ Add account',
    adminColClass: 'CLASS',
    adminColTeacher: 'TEACHER',
    adminColStudents: 'STUDENTS',
    adminColParents: 'REGISTERED PARENTS',
    adminColRate: 'READING RATE',
    adminNotMatching: 'No matching class.',
    adminParentsInClass: 'parents in classes',
    adminInvites: 'Invitations',
    adminNoInvites: 'No invitations yet.',
    adminWaiting: 'Pending',
    adminRegistered: 'Registered',
    adminCopyInvite: 'Copy invite link',
    adminInviteCopied: 'Invite link copied',
    adminInviteSaved: 'Invitation saved',
    adminRole: 'Role',
    adminRoleTeacher: 'Teacher',
    adminRoleParent: 'Parent',
    adminEmail: 'Email',
    adminClass: 'Class (optional)',
    adminNone: '— None —',
    adminSave: 'Save',
    adminCancel: 'Cancel',
    adminNotisTitle: 'School-wide notice',
    adminAudience: 'Will be sent to',
    adminParents: 'parents and',
    adminTeachers: 'teachers',
    adminNoticeType: 'Notice type',
    adminFieldTitle: 'Title',
    adminFieldMessage: 'Message',
    adminFieldStart: 'Start date',
    adminFieldEnd: 'End date',
    adminFieldEndHint: '(optional — for multi-day events like holidays)',
    adminErrStart: 'Please pick a notice date.',
    adminErrEnd: 'End date must be the same as or after the start date.',
    adminErrSend: 'Notice could not be sent. Please try again.',
    adminEmergencyNote: 'Emergency notices are pinned at the top of every parent’s message list with a red label.',
    adminSend: 'Send to the whole school',
    adminSending: 'Sending…',
    adminSentList: 'Sent notices',
    adminSentEmpty: 'Notices you send will appear here.',
    adminSentOn: 'sent',
    adminViewDash: 'View dashboard',
    adminWriteAnother: 'Write another notice',
    adminSuccessBody: 'is now in every parent’s message list and in Latest notices.',

    registeredChildren: "Registered Children",
    registeredChildrenDesc: "Information will be loaded",

    unreadMessages: "Unread Messages",
    unreadMessagesDesc: "Waiting for data connection",

    consentForms: "Consent Forms",
    consentStatus: "Application status",

    schoolActivities: "School Activities",
    upcomingActivities: "Upcoming Activities",
    schoolMessages: "School Messages",
    latest: "Latest",

    noMessages: "No messages available yet",
    schoolMessagesHint: "Messages from the school will appear here.",

    noActivities: "No activities available",
    upcomingActivitiesHint: "School activity schedules will appear here.",

    noData: "No information available at the moment.",

    dashboardDescription:
      "Monitor your child's school messages and activities here.",

    tomorrowBag: "School Bag Preparation",
    bagDescription:
      "Check your child's school requirements before going to school.",
    goToSchoolBag: "Go to Tomorrow's School Bag",

    language: "Language",
    malay: "Bahasa Melayu",
    english: "English",

    save: "Save",
    cancel: "Cancel",
    search: "Search",
    loading: "Loading...",

    login: "Log In",
    email: "Email",
    password: "Password",
    submit: "Submit",

    childSection: "MY CHILDREN",
    sampleChildProfile: "Example child profile",

    // Children page
    childProfile: "Child Profile",
    schoolingInfo: "School Information",
    schoolName: "School Name",
    notLinked: "Not linked yet",
    className: "Class",
    year: "Year",
    classTeacher: "Class Teacher",
    unavailable: "Not available yet",
    additionalInfo: "Additional Information",
    attendanceDevelopment: "Your child's attendance and development information will appear here.",

    // School bag page
    requirementsList: "Items Checklist",
    noItemsFromTeacher: "No item checklist provided by the teacher yet.",
    homework: "Homework",
    noTasks: "No assignments available at the moment.",
    teacherNotes: "Notes from Teacher",
    preparationNotes: "Preparation notes from the teacher will appear here.",

    // Messages page
    allMessages: "All Messages",
    messageCount: "Total messages",
    unread: "Unread",
    newMessages: "New messages",
    read: "Read",
    messagesRead: "Messages read",
    inbox: "Inbox",
    noSchoolMessages: "No messages from the school yet.",

    // Category labels (badges) — shared by parent + teacher portals
    catAll: "All",
    statusIncomplete: "Incomplete",
    catAnnouncement: "Announcement",
    catHomework: "Homework",
    catEvent: "Event",
    catPayment: "Payment",
    catConsent: "Consent",

    // Teacher portal
    tPortal: "Teacher portal",
    tDashboard: "Dashboard",
    tMyPosts: "My messages",
    tMyPostsSub: "Manage all the messages you send to parents: see who has read, search and filter by category or status.",
    tCreate: "Create a message",
    tMyClass: "Class & students",
    tAssignments: "Teaching assignments",
    tAssignmentsIntro: "Manage your class-teacher role and the subjects you teach for the current school session. Changes never delete previous years' records.",
    tAssignmentsYearLabel: "Current academic year:",
    tAssignmentsNoYear: "The academic year has not been set. Please contact the school admin.",
    tAssignmentsClassTeacherTitle: "Class teacher",
    tAssignmentsClassTeacherText: "Class teachers send general messages to all parents in their class. Not a class teacher? Just add your subjects below.",
    tAssignmentsIAmClassTeacher: "I am a class teacher",
    tAssignmentsPickClass: "Assigned class",
    tAssignmentsChooseClass: "— Choose a class —",
    tAssignmentsCurrentHomeroom: "Current class:",
    tAssignmentsSubjectsTitle: "Subjects taught",
    tAssignmentsSubjectsText: "Pick your subjects and the classes you teach them to. Parents receive subject messages based on these assignments.",
    tAssignmentsNoSubjects: "No subjects assigned yet. Add your first subject below.",
    tAssignmentsSubjectCol: "SUBJECT",
    tAssignmentsClassesCol: "ASSIGNED CLASSES",
    tAssignmentsAddSubject: "Add a subject",
    tAssignmentsChooseSubject: "— Choose a subject —",
    tAssignmentsPickSubject: "Please pick a subject.",
    tAssignmentsPickClasses: "Please pick at least one class.",
    tAssignmentsRemoveClass: "Remove class",
    tAssignmentsAddButton: "Add assignment",
    tAssignmentsSave: "Save",
    tAssignmentsSaved: "Assignments saved.",
    tClassCard: "MY CLASS",
    tStudents: "students",
    tRegisteredParents: "registered parents",
    tTotalPosts: "Total messages:",
    tSearchPosts: "Search messages",
    tRead: "read",
    tRemind: "Remind {n} parents",
    tReminderSent: "Reminder sent",
    tAllRead: "All read",
    tEditTooltip: "Edit",
    tDeleteTooltip: "Delete",
    tEditAria: "Edit message",
    tDeleteAria: "Delete message",
    tDeleteTitle: "Delete this message?",
    tDeleteText: "Parents will no longer see it.",
    tDeleteImpact: "{n} parents have read",
    tDeleteForms: "{n} forms answered",
    tCancel: "Cancel",
    tYesDelete: "Yes, delete",
    tDeleting: "Deleting…",
    tDeletedToast: "Message deleted",
    tUpdatedToast: "Message updated",
    tSendToClass: "Send to class",
    tSendToSubjectClass: "Send subject message",
    tMessageType: "Message type",
    tKindClass: "Class teacher message",
    tKindSubject: "Subject teacher message",
    tKindClassPick: "Class (as class teacher)",
    tKindSubjectPick: "Subject",
    tKindSubjectClassPick: "Class for this subject",
    tSending: "Sending…",
    tSaveChanges: "Save changes",
    tSaving: "Saving…",
    tEditPost: "Edit message",
    tCategory: "Category",
    tPriority: "Priority",
    tTitle: "Title",
    tMessage: "Message",
    tDeadline: "Deadline (for Tomorrow's Bag)",
    tChecklist: "Checklist (one item per line)",
    tRequiresConsent: "Requires consent form (parent signature)",
    tConsentLocked: "This consent form has been answered by parents — it cannot be withdrawn.",
    tNoClassWarning: "You are not a class teacher yet — messages cannot be sent.",
    tEditHint: "Parents who have read it will see the UPDATED badge.",
    tBackToPosts: "Back to My Messages",
    tLoading: "Loading…",
    tNoResults: "No matching messages. Try another word.",
    tNewSent: "Newly sent",
    tWeekly: "Weekly",
    tPriorityHigh: "Important",
    tPriorityUrgent: "Urgent",
    tApprove: "allow",
    tDeny: "don't allow",
    tPending: "not answered",
    tConsentAnswers: "Consent form answers",
    tClassLabel: "Class",
    tNoClass: "No class",
    tPesanCikgu: "Pesan Cikgu",
    tNotFoundMsg: "Message not found.",
    tNotFoundDeleted: "Message not found or already deleted.",
    tNotAllowed: "You are not allowed to edit this message.",
    tClassTeacherOf: "Class teacher",
    tHeroGreat: "Class {cls} is doing great this week!",
    tHeroRemind: "Let’s remind parents who haven’t read",
    tAvgRead: "average read",
    tActivePosts: "active messages",
    tUnreadParents: "unread",
    tNeedsAction: "Needs action",
    tNoNeedsAction: "No parents left unread. Well done!",
    tParentsHaventRead: "{n} parents haven’t read",
    tReminderSentTo: "Reminder sent to {n} parents",
    tWeek: "This week",
    tFormsSigned: "Forms signed",
    tBagReady: "Bags ready before 9 pm",
    tRemindersSent: "Automatic reminders sent",
    tRemindOne: "Remind 1 parent",
    tRemindMany: "Remind {n} parents",
    tStudentsOne: "1 student",
    tStudentsMany: "{n} students",
    tDashboardDate: "Monday, 30 November 2026",
    tMyClassIs: "Class & students: {cls}",
    tRegisteredParentsStat: "registered parents",
    tUnregistered: "not registered",
    tClassesAndCodes: "Classes & join codes",
    tCreateClass: "+ Create class",
    tNoClasses: "You have no classes yet. Tap \"+ Create class\" to start.",
    tClassCodeLabel: "CLASS CODE",
    tCopyCode: "Copy code",
    tCopied: "✓ Copied",
    tNewClassCreated: "✓ New class created — share the code above with parents.",
    tClassCreatedMsg: "Class {name} created! Code:",
    tClassNameLabel: "Class name",
    tClassNamePh: "e.g. 3 Amanah",
    tLevel: "Level (Year)",
    tYear: "Year {n}",
    tCreating: "Creating…",
    tCreateBtn: "Create",
    tStudentsCol: "STUDENT",
    tParentsCol: "PARENT / GUARDIAN",
    tAccountCol: "ACCOUNT",
    tReadsWeekCol: "READ THIS WEEK",
    tRegistered: "Registered",
    tNotRegistered: "Not registered",
    tSendLinkCode: "Send join code",
    tCodeSent: "Code sent",
    tLinkSentTo: "Join code sent to {name}",
    tShowing: "Showing {shown} of {total} students",
    tLoginRequired: "Please log in.",

    // Calendar page
    activitySchedule: "Activity Schedule",
    noScheduledActivities: "No activities scheduled at the moment.",
    importantDates: "Important Dates",
    importantDatesInfo: "Important school dates will appear here.",
    calendarAnnouncements: "Calendar Announcements",
    scheduleAnnouncements: "School schedule announcements will appear here.",
    calAllChildren: "All children",
    calToday: "Today",
    calLegendSchool: "School notice",
    calLegendClass: "Class message",
    calLegendHomework: "Homework",
    calLegendEvent: "Event",
    calLegendPayment: "Payment",
    calLegendConsent: "Consent form",
    calLoading: "Loading calendar…",
    calEmpty: "Nothing scheduled for this month.",
    calErrorLoad: "Failed to load the calendar. Please try again.",
    calDetailClass: "Class",
    calDetailSchool: "Whole school",
    calDetailSender: "From",
    calDetailDate: "Date",
    calOpenMessages: "Open in Messages",
    calAnswerForm: "Answer form",
    calUntil: "to",
        calDueLabel: "deadline",
    calDayMon: "Mon",
    calDayTue: "Tue",
    calDayWed: "Wed",
    calDayThu: "Thu",
    calDayFri: "Fri",
    calDaySat: "Sat",
    calDaySun: "Sun",
    calMonthJan: "January",
    calMonthFeb: "February",
    calMonthMar: "March",
    calMonthApr: "April",
    calMonthMay: "May",
    calMonthJun: "June",
    calMonthJul: "July",
    calMonthAug: "August",
    calMonthSep: "September",
    calMonthOct: "October",
    calMonthNov: "November",
    calMonthDec: "December",

    // Consent page
    pendingAction: "Pending Action",
    formsNotAnswered: "Forms awaiting response",
    approved: "Approved",
    formsAgreed: "Forms approved",
    notAgreed: "Not Approved",
    formsNotAgreed: "Forms not approved",
    formsList: "Forms List",
    noConsentForms: "No consent forms from the school yet.",

    // Page subtitles
    childrenSubtitle: "View your child's profile and school information.",
    bagSubtitle: "Help your child prepare for school.",
    messagesSubtitle: "All announcements and messages from the school.",
    calendarSubtitle: "Check your child's school schedule and activities.",
    consentSubtitle: "Review and manage your child's activity consent forms.",
  },
};

export type TranslationKey = keyof typeof translations.ms;

// Landing/auth dictionary (moved from src/i18n — same shape, keyed access).
import { bm as landingBm, type Dict as LandingDict } from "./landing-bm";
import { en as landingEn } from "./landing-en";

const landingDicts: Record<Language, LandingDict> = {
  ms: landingBm,
  en: landingEn,
};
type LandingKey = keyof LandingDict;

type LanguageContextType = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext =
  createContext<LanguageContextType | null>(null);

export function LanguageProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [language, setLanguageState] =
    useState<Language>("ms");

  useEffect(() => {
    const saved = localStorage.getItem(
      "pesan-cikgu-language"
    );

    if (saved === "ms" || saved === "en") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
      setLanguageState(saved);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;

    localStorage.setItem(
      "pesan-cikgu-language",
      language
    );
  }, [language]);

  function setLanguage(value: Language) {
    setLanguageState(value);
  }

  function t(key: TranslationKey) {
    return translations[language][key];
  }

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used inside LanguageProvider"
    );
  }

  return context;
}

/**
 * Landing/auth API: `const { t, lang, toggle } = useLang()` with `t.heroTitle`
 * (dict access). Back-compat alias for the old src/i18n provider.
 */
const LandingContext = createContext<{
  lang: Language;
  t: LandingDict;
  setLang: (l: Language) => void;
  toggle: () => void;
}>({
  lang: "ms",
  t: landingDicts.ms,
  setLang: () => {},
  toggle: () => {},
});

export function LandingLanguageBridge({ children }: { children: ReactNode }) {
  const { language, setLanguage } = useLanguage();
  const value = {
    lang: language,
    t: landingDicts[language],
    setLang: setLanguage,
    toggle: () => setLanguage(language === "ms" ? "en" : "ms"),
  };
  return <LandingContext.Provider value={value}>{children}</LandingContext.Provider>;
}

export function useLang() {
  return useContext(LandingContext);
}