/**
 * Turns raw Supabase / Postgres / network errors into short user messages in
 * the language currently selected (BM by default, EN when the switch is on
 * EN — LanguageProvider keeps <html lang> in sync). Messages raised by our
 * own SQL functions are written in BM; their English versions are below.
 */

const isEnglish = () =>
  typeof document !== "undefined" && document.documentElement.lang === "en";

/** Our SQL exceptions (BM prefix) → English. */
const SQL_MESSAGES_EN: [bmPrefix: string, en: string][] = [
  ["Pesanan tidak dijumpai", "Message not found."],
  ["Anda tidak dibenarkan mengedit", "You are not allowed to edit this message."],
  ["Anda tidak dibenarkan memadam", "You are not allowed to delete this message."],
  ["Anda tidak dibenarkan menghantar peringatan", "You are not allowed to send a reminder for this message."],
  ["Borang kebenaran ini sudah dijawab", "This consent form already has answers. It cannot be withdrawn."],
  ["Cikgu sudah menjadi guru kelas", "This teacher is already a class teacher of another class this year. Change it under Teaching assignments."],
  ["Kelas sudah ditugaskan", "This class is already assigned to another teacher."],
  ["Kelas ini sudah ada guru kelas", "This class already has a class teacher."],
  ["Hanya cikgu boleh", "Only teachers can do this."],
  ["Tiada tahun persekolahan semasa", "There is no current school year. Contact the school admin."],
  ["Hanya ibu bapa boleh", "Only parents can do this."],
  ["Sila masukkan nama penuh anak", "Please enter the child's full name."],
  ["Kod kelas tidak sah", "Invalid class code. Check the code from the teacher."],
  ["Kod keluarga tidak sah", "Invalid family code. Ask your partner for it (My Children → Family code)."],
  ["Anak ini sudah dihubungkan dengan 3 penjaga", "This child is already linked to 3 guardians. Contact the class teacher."],
  ["Hanya admin boleh", "Only the school admin can do this."],
  ["Status tidak sah", "Invalid status."],
  ["Akaun cikgu tidak dijumpai", "Teacher account not found."],
];

export function friendlyError(err: unknown): string {
  const en = isEnglish();
  const L = (ms: string, english: string) => (en ? english : ms);
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String((err as { message: unknown }).message)
        : String(err ?? "");
  const m = raw.toLowerCase();

  if (!raw) return L("Ralat tidak diketahui. Cuba lagi.", "Unknown error. Please try again.");
  if (m.includes("failed to fetch") || m.includes("networkerror") || m.includes("load failed"))
    return L(
      "Tiada sambungan internet. Semak sambungan anda dan cuba lagi.",
      "No internet connection. Check your connection and try again.",
    );
  if (m.includes("jwt") || m.includes("not authenticated") || m.includes("auth session missing"))
    return L("Sesi anda telah tamat. Sila log masuk semula.", "Your session has expired. Please log in again.");
  if (m.includes("classes_name_key") || (m.includes("duplicate key") && m.includes("name")))
    return L(
      "Nama kelas ini sudah wujud. Guna nama lain (contoh: 3 Amanah).",
      "This class name already exists. Use another name (e.g. 3 Amanah).",
    );
  if (m.includes("consent_responses_one_per_child") || m.includes("consent_responses_form_id_child_id_key"))
    return L("Borang ini sudah dijawab untuk anak ini.", "This form has already been answered for this child.");
  if (m.includes("duplicate key")) return L("Rekod ini sudah wujud.", "This record already exists.");
  if (m.includes("row-level security") || m.includes("permission denied"))
    return L("Anda tidak dibenarkan melakukan tindakan ini.", "You are not allowed to do this.");
  if (m.includes("invalid input syntax for type uuid"))
    return L("Data tidak sah. Muat semula halaman dan cuba lagi.", "Invalid data. Reload the page and try again.");
  if (m.includes("parent_phone"))
    return L(
      "Nombor telefon tidak sah. Contoh: 012-345 6789 (atau biarkan kosong).",
      "Invalid phone number. Example: 012-345 6789 (or leave it empty).",
    );
  if (m.includes("violates check constraint"))
    return L("Maklumat tidak sah. Semak semula borang.", "Invalid details. Please check the form.");
  if (m.includes("rate limit") || m.includes("too many requests"))
    return L(
      "Terlalu banyak percubaan. Cuba lagi selepas beberapa minit.",
      "Too many attempts. Try again in a few minutes.",
    );

  if (en) {
    const hit = SQL_MESSAGES_EN.find(([prefix]) => raw.startsWith(prefix));
    if (hit) return hit[1];
  }
  return raw;
}
