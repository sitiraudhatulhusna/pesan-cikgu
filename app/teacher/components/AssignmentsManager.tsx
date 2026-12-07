"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type {
  AcademicYearInfo,
  ClassOption,
  ClassTeacherAssignment,
  SubjectAssignment,
  SubjectOption,
} from "@/lib/teacher/data";

const inputClass =
  "h-12 rounded-input border-2 border-line bg-white px-3.5 text-[15px] font-bold text-[#1F2937] outline-none";

/**
 * Tugasan Mengajar manager: guru kelas role + subject × class grid, all for
 * the current academic year. Past years' rows are never touched — writes are
 * scoped to the current year and RLS enforces that server-side too.
 */
export function AssignmentsManager({
  year,
  initialClassTeacher,
  initialSubjects,
  classDirectory,
  subjectCatalog,
}: {
  year: AcademicYearInfo | null;
  initialClassTeacher: ClassTeacherAssignment | null;
  initialSubjects: SubjectAssignment[];
  classDirectory: ClassOption[];
  subjectCatalog: SubjectOption[];
}) {
  const router = useRouter();
  const { t } = useLanguage();

  const [isClassTeacher, setIsClassTeacher] = useState(
    initialClassTeacher !== null,
  );
  const [classId, setClassId] = useState(initialClassTeacher?.classId ?? "");
  const [subjects] = useState(initialSubjects);
  // Add-row state: subject id + multi-class selection.
  const [newSubjectId, setNewSubjectId] = useState("");
  const [newClassIds, setNewClassIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const usedSubjectIds = new Set(subjects.map((s) => s.subjectId));
  const availableSubjects = subjectCatalog.filter(
    (s) => !usedSubjectIds.has(s.id),
  );

  function flash(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 2600);
  }

  async function run(action: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    try {
      const message = await action();
      if (message) flash(message);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  /** Saves the guru kelas assignment (upsert or delete on the current year). */
  function saveClassTeacher(nextIsTeacher: boolean, nextClassId: string) {
    if (nextIsTeacher && !nextClassId) {
      setError(t("tAssignmentsPickClass"));
      return;
    }
    run(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !year) throw new Error(t("tAssignmentsNoYear"));

      if (!nextIsTeacher) {
        if (initialClassTeacher) {
          const { error: delError } = await supabase
            .from("teacher_class_assignments")
            .delete()
            .eq("teacher_id", user.id)
            .eq("class_id", initialClassTeacher.classId)
            .eq("academic_year_id", year.id);
          if (delError) throw delError;
        }
        return t("tAssignmentsSaved");
      }

      // Changing homeroom class A → B must delete A first: the unique index
      // teacher_class_one_homeroom_per_year allows only one true-row per
      // teacher per year, so the upsert alone would fail while A exists.
      if (initialClassTeacher && initialClassTeacher.classId !== nextClassId) {
        const { error: swapError } = await supabase
          .from("teacher_class_assignments")
          .delete()
          .eq("teacher_id", user.id)
          .eq("class_id", initialClassTeacher.classId)
          .eq("academic_year_id", year.id);
        if (swapError) throw swapError;
      }

      const { error: upsertError } = await supabase
        .from("teacher_class_assignments")
        .upsert(
          {
            teacher_id: user.id,
            class_id: nextClassId,
            academic_year_id: year.id,
            is_class_teacher: true,
          },
          { onConflict: "teacher_id,class_id,academic_year_id" },
        );
      if (upsertError) throw upsertError;
      return t("tAssignmentsSaved");
    });
  }

  /** Adds the subject × classes rows currently picked in the add-row. */
  function addSubject() {
    if (!newSubjectId) {
      setError(t("tAssignmentsPickSubject"));
      return;
    }
    if (newClassIds.length === 0) {
      setError(t("tAssignmentsPickClasses"));
      return;
    }
    run(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !year) throw new Error(t("tAssignmentsNoYear"));

      const rows = newClassIds.map((classId) => ({
        teacher_id: user.id,
        subject_id: newSubjectId,
        class_id: classId,
        academic_year_id: year.id,
      }));
      const { error: insertError } = await supabase
        .from("teacher_subject_assignments")
        .upsert(rows, {
          onConflict: "teacher_id,subject_id,class_id,academic_year_id",
        });
      if (insertError) throw insertError;

      const subjectName =
        subjectCatalog.find((s) => s.id === newSubjectId)?.name ?? "";
      setNewSubjectId("");
      setNewClassIds([]);
      return `${t("tAssignmentsSaved")}: ${subjectName}`;
    });
  }

  /** Removes one class from a subject (or the whole subject row if last). */
  function removeSubjectClass(subjectId: string, classId: string) {
    run(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !year) throw new Error(t("tAssignmentsNoYear"));

      const { error: delError } = await supabase
        .from("teacher_subject_assignments")
        .delete()
        .eq("teacher_id", user.id)
        .eq("subject_id", subjectId)
        .eq("class_id", classId)
        .eq("academic_year_id", year.id);
      if (delError) throw delError;
      return t("tAssignmentsSaved");
    });
  }

  function toggleNewClass(id: string) {
    setNewClassIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="tp-heading m-0 text-3xl font-extrabold md:text-[32px]">
          {t("tAssignments")}
        </h1>
        <p className="mt-1.5 max-w-xl text-[15px] font-bold text-[#5B6475]">
          {t("tAssignmentsIntro")}
        </p>
      </div>

      {year && (
        <p className="text-sm font-extrabold text-[#5B6475]">
          {t("tAssignmentsYearLabel")}{" "}
          <span className="rounded-pill bg-teacher-light px-3 py-1 text-teacher-text">
            {year.name}
          </span>
        </p>
      )}
      {!year && (
        <p
          role="alert"
          className="rounded-card border-2 border-[#FFE4DE] bg-[#FFF7F5] p-4 text-sm font-bold text-[#B42318]"
        >
          {t("tAssignmentsNoYear")}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm font-bold text-red-500">
          {error}
        </p>
      )}

      {/* --- Guru kelas --- */}
      <section className="rounded-card border-2 border-line-soft bg-white p-5">
        <h2 className="tp-heading m-0 text-xl font-extrabold">
          {t("tAssignmentsClassTeacherTitle")}
        </h2>
        <p className="mt-1 text-sm font-semibold text-muted">
          {t("tAssignmentsClassTeacherText")}
        </p>

        <label className="mt-4 flex items-center gap-3 text-[15px] font-extrabold">
          <input
            type="checkbox"
            checked={isClassTeacher}
            onChange={(e) => {
              const next = e.target.checked;
              setIsClassTeacher(next);
              if (!next) saveClassTeacher(false, "");
            }}
            disabled={busy || !year}
            className="h-5 w-5 accent-[#6D28D9]"
          />
          {t("tAssignmentsIAmClassTeacher")}
        </label>

        {isClassTeacher && (
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-black">
              {t("tAssignmentsPickClass")}
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                disabled={busy || !year || classDirectory.length === 0}
                className={`${inputClass} min-w-56`}
              >
                <option value="">{t("tAssignmentsChooseClass")}</option>
                {classDirectory.map((c) => (
                  <option key={c.id} value={c.id}>
                    Tahun {c.level} — {c.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => saveClassTeacher(true, classId)}
              disabled={busy || !year || !classId}
              className="btn-chunky h-12 rounded-pill bg-teacher px-6 font-extrabold text-white"
              style={{ boxShadow: "0 5px 0 #4C1D95" }}
            >
              {t("tAssignmentsSave")}
            </button>
          </div>
        )}

        {isClassTeacher && initialClassTeacher && (
          <p className="mt-3 text-sm font-extrabold text-teacher-text">
            {t("tAssignmentsCurrentHomeroom")}{" "}
            {initialClassTeacher.className}
          </p>
        )}
      </section>

      {/* --- Subjects grid --- */}
      <section className="rounded-card border-2 border-line-soft bg-white p-5">
        <h2 className="tp-heading m-0 text-xl font-extrabold">
          {t("tAssignmentsSubjectsTitle")}
        </h2>
        <p className="mt-1 text-sm font-semibold text-muted">
          {t("tAssignmentsSubjectsText")}
        </p>

        {subjects.length === 0 ? (
          <p className="mt-4 rounded-[18px] bg-teacher-light p-4 text-sm font-bold text-teacher-text">
            {t("tAssignmentsNoSubjects")}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[18px] border-2 border-line-soft">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="bg-[#FBFCFE] text-left text-xs font-black text-[#5B6475]">
                  <th className="px-4 py-3">{t("tAssignmentsSubjectCol")}</th>
                  <th className="px-4 py-3">{t("tAssignmentsClassesCol")}</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.subjectId} className="border-t-2 border-line-soft">
                    <td className="px-4 py-3 font-black">{s.subjectName}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-2">
                        {s.classes.map((c) => (
                          <span
                            key={c.id}
                            className="flex items-center gap-1.5 rounded-pill bg-teacher-light px-3 py-1 text-xs font-extrabold text-teacher-text"
                          >
                            {c.name}
                            <button
                              type="button"
                              aria-label={`${t("tAssignmentsRemoveClass")} ${c.name}`}
                              onClick={() =>
                                removeSubjectClass(s.subjectId, c.id)
                              }
                              disabled={busy || !year}
                              className="font-black text-teacher-text/70 hover:text-teacher-text disabled:opacity-40"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Add subject row */}
        <div className="mt-5 flex flex-col gap-3 rounded-[18px] border-2 border-dashed border-line p-4">
          <span className="text-sm font-black">
            {t("tAssignmentsAddSubject")}
          </span>
          <div className="flex flex-wrap gap-3">
            <select
              value={newSubjectId}
              onChange={(e) => setNewSubjectId(e.target.value)}
              disabled={busy || !year || availableSubjects.length === 0}
              className={`${inputClass} min-w-52`}
              aria-label={t("tAssignmentsSubjectCol")}
            >
              <option value="">{t("tAssignmentsChooseSubject")}</option>
              {availableSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            {classDirectory.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={newClassIds.includes(c.id)}
                onClick={() => toggleNewClass(c.id)}
                disabled={busy || !year}
                className="h-9 rounded-pill px-3.5 text-sm font-black"
                style={
                  newClassIds.includes(c.id)
                    ? { background: "#6D28D9", color: "#fff" }
                    : {
                        background: "#fff",
                        color: "#1F2937",
                        border: "2px solid #ECEEF3",
                      }
                }
              >
                {c.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={addSubject}
            disabled={busy || !year || !newSubjectId || newClassIds.length === 0}
            className="btn-chunky h-12 self-start rounded-pill bg-teacher px-6 font-extrabold text-white disabled:opacity-50"
            style={{ boxShadow: "0 5px 0 #4C1D95" }}
          >
            {t("tAssignmentsAddButton")}
          </button>
        </div>
      </section>

      {toast && (
        <div
          role="status"
          className="animate-pop-in fixed bottom-7 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-[#1F2937] px-4.5 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(17,24,39,0.25)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
