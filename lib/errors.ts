/**
 * Turns raw Supabase / Postgres / network errors into short Bahasa Melayu
 * messages for users. Messages raised by our own SQL functions are already
 * in BM and pass through unchanged.
 */
export function friendlyError(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String((err as { message: unknown }).message)
        : String(err ?? "");
  const m = raw.toLowerCase();

  if (!raw) return "Ralat tidak diketahui. Cuba lagi.";
  if (m.includes("failed to fetch") || m.includes("networkerror") || m.includes("load failed"))
    return "Tiada sambungan internet. Semak sambungan anda dan cuba lagi.";
  if (m.includes("jwt") || m.includes("not authenticated") || m.includes("auth session missing"))
    return "Sesi anda telah tamat. Sila log masuk semula.";
  if (m.includes("classes_name_key") || (m.includes("duplicate key") && m.includes("name")))
    return "Nama kelas ini sudah wujud. Guna nama lain (contoh: 3 Amanah).";
  if (m.includes("consent_responses_one_per_child"))
    return "Borang ini sudah dijawab untuk anak ini.";
  if (m.includes("duplicate key"))
    return "Rekod ini sudah wujud.";
  if (m.includes("row-level security") || m.includes("permission denied"))
    return "Anda tidak dibenarkan melakukan tindakan ini.";
  if (m.includes("invalid input syntax for type uuid"))
    return "Data tidak sah. Muat semula halaman dan cuba lagi.";
  if (m.includes("violates check constraint"))
    return "Maklumat tidak sah. Semak semula borang.";
  if (m.includes("rate limit") || m.includes("too many requests"))
    return "Terlalu banyak percubaan. Cuba lagi selepas beberapa minit.";
  return raw;
}
