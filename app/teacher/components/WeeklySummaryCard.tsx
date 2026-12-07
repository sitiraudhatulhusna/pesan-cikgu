import { getWeeklySummary } from "@/lib/teacher/data";
import { WeeklySummaryBody, WeeklyHeading } from "./WeeklySummaryBody";

export async function WeeklySummaryCard() {
  const summary = await getWeeklySummary();

  return (
    <div className="flex flex-col gap-2 rounded-[26px] border-2 border-[#ECEEF3] p-4.5">
      <h3 className="tp-heading m-0 text-[21px] font-extrabold">
        <WeeklyHeading />
      </h3>
      <WeeklySummaryBody
        formsSigned={summary.formsSigned}
        bagReady={summary.bagReady}
        remindersSent={summary.remindersSent}
      />
    </div>
  );
}
