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

type TranslationKey = keyof typeof translations.ms;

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