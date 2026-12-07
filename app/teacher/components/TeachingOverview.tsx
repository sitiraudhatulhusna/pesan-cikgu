import { getTeachingOverview } from "@/lib/teacher/data";
import { TeachingOverviewBody } from "./TeachingOverviewBody";

/**
 * "Kelas & subjek saya" on the teacher dashboard. Data is fetched on the
 * server; the client body renders it in BM or EN.
 */
export async function TeachingOverview() {
  const overview = await getTeachingOverview();
  return <TeachingOverviewBody overview={overview} />;
}
