import { getWeeklySummary } from "@/lib/teacher/data";

export async function WeeklySummaryCard() {
  const summary = await getWeeklySummary();

  const rows: Array<[string, string]> = [
    ["Borang ditandatangani", summary.formsSigned],
    ["Beg siap sebelum 9 mlm", summary.bagReady],
    ["Peringatan automatik dihantar", summary.remindersSent],
  ];

  return (
    <div className="flex flex-col gap-2 rounded-[26px] border-2 border-[#ECEEF3] p-4.5">
      <h3 className="tp-heading m-0 text-[21px] font-extrabold">
        Minggu ini
      </h3>
      {rows.map(([label, value]) => (
        <span
          key={label}
          className="flex items-center justify-between gap-3 text-sm font-extrabold"
        >
          <span className="text-[#5B6475]">{label}</span>
          <span className="text-right">{value}</span>
        </span>
      ))}
    </div>
  );
}
