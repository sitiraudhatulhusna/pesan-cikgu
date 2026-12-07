import { MessageForm } from "../components/MessageForm";
import { CreateHeading } from "../components/CreateHeading";
import { NoAssignmentsNotice } from "../components/NoAssignmentsNotice";
import { getAnnouncementOptions } from "@/lib/teacher/data";

export const metadata = {
  title: "Cipta pesanan – Portal Cikgu",
};

export default async function CreateMessagePage() {
  const options = await getAnnouncementOptions();

  const noOptions =
    options.classTeacherClasses.length === 0 && options.subjects.length === 0;

  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <CreateHeading
          className={
            options.classTeacherClasses.length === 1
              ? options.classTeacherClasses[0].name
              : null
          }
        />

        {noOptions ? (
          <NoAssignmentsNotice />
        ) : (
          <MessageForm mode="create" options={options} classId={null} />
        )}
      </div>
    </main>
  );
}
