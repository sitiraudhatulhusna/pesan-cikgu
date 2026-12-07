"use client";

import { useEffect, useState } from "react";
import {
  ParentPageShell,
  ParentCard,
  EmptyState,
} from "../components/ParentPageShell";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";
import { friendlyError } from "@/lib/errors";
import { childColor } from "@/lib/childColors";
import { useL } from "@/lib/i18n/useL";

interface ConsentForm {
  id: string;
  title: string;
  message_id: string | null;
  class_id: string | null;
}

interface ChildRow {
  id: string;
  full_name: string;
  class_id: string | null;
}

interface ResponseRow {
  id: string;
  form_id: string;
  child_id: string;
  response: string;
}

export default function ConsentPage() {
  const { t } = useLanguage();
  const L = useL();
  const supabase = createClient();
  const [forms, setForms] = useState<ConsentForm[]>([]);
  const [children, setChildren] = useState<ChildRow[]>([]);
  const [responses, setResponses] = useState<ResponseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Errors from the answer dialog stay in the dialog (the list stays visible).
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Per-form, per-child answer dialog state.
  const [answering, setAnswering] = useState<{ form: ConsentForm; child: ChildRow } | null>(null);
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [signaturePath, setSignaturePath] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError(L("Sila log masuk.", "Please log in."));
        setLoading(false);
        return;
      }

      const { data: links } = await supabase
        .from("parent_children")
        .select("child_id")
        .eq("parent_id", user.id);

      const childIds = (links ?? []).map((l) => l.child_id);

      let kids: ChildRow[] = [];
      if (childIds.length > 0) {
        const { data: kidsData, error: kidsError } = await supabase
          .from("children")
          .select("id, full_name, class_id")
          .in("id", childIds)
          .order("full_name");
        if (kidsError) {
          setError(friendlyError(kidsError));
          setLoading(false);
          return;
        }
        kids = kidsData ?? [];
      }
      setChildren(kids);

      const { data: formRows, error: formError } = await supabase
        .from("consent_forms")
        .select("id, title, message_id, class_id")
        .order("created_at", { ascending: false });

      if (formError) {
        setError(friendlyError(formError));
        setLoading(false);
        return;
      }
      // Hide forms whose teacher message was deleted.
      const msgIds = (formRows ?? [])
        .map((f) => f.message_id)
        .filter((id): id is string => !!id);
      let liveMsgIds = new Set<string>();
      if (msgIds.length > 0) {
        const { data: live } = await supabase
          .from("messages")
          .select("id")
          .in("id", msgIds)
          .is("deleted_at", null);
        liveMsgIds = new Set((live ?? []).map((m) => m.id as string));
      }
      setForms(
        (formRows ?? []).filter((f) => !f.message_id || liveMsgIds.has(f.message_id)),
      );

      const { data: respRows, error: respError } = await supabase
        .from("consent_responses")
        .select("id, form_id, child_id, response")
        // Per child, not per parent: the other parent may have answered.
        .in("child_id", kids.length ? kids.map((k) => k.id) : ["00000000-0000-0000-0000-000000000000"]);

      if (respError) setError(friendlyError(respError));
      setResponses(respRows ?? []);
      setLoading(false);
    }

    load();
  }, [supabase]);

  const respondedKey = (formId: string, childId: string) => `${formId}:${childId}`;
  const responseMap = new Map(
    responses.map((r) => [respondedKey(r.form_id, r.child_id), r.response])
  );

  // A class form only concerns the children in that class; a school-wide
  // form (class_id null) concerns every child.
  const childrenFor = (form: ConsentForm) =>
    children.filter((c) => !form.class_id || c.class_id === form.class_id);

  const pending = forms.filter((f) =>
    childrenFor(f).some((c) => !responseMap.has(respondedKey(f.id, c.id)))
  ).length;
  const approved = responses.filter((r) => r.response === "Saya benarkan").length;
  const denied = responses.filter((r) => r.response === "Tidak benarkan").length;

  async function submitResponse(response: "Saya benarkan" | "Tidak benarkan") {
    if (!answering) return;
    setBusyId(answering.form.id);
    const { error } = await supabase.from("consent_responses").insert({
      form_id: answering.form.id,
      child_id: answering.child.id,
      parent_id: (await supabase.auth.getUser()).data.user?.id,
      response,
      parent_name: parentName.trim(),
      parent_phone: parentPhone.trim(),
      // Typed signature; falls back to the typed full name.
      signature_path: signaturePath.trim() || parentName.trim(),
    });

    setBusyId(null);
    if (error) {
      setSubmitError(friendlyError(error));
      return;
    }
    setResponses((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}`,
        form_id: answering.form.id,
        child_id: answering.child.id,
        response,
      },
    ]);
    setAnswering(null);
    setParentName("");
    setParentPhone("");
    setSignaturePath("");
  }

  return (
    <ParentPageShell
      title={t("consent")}
      subtitle={t("consentSubtitle")}
    >
      <div className="grid gap-5 md:grid-cols-3">
        <ParentCard title={t("pendingAction")}>
          <p className="text-3xl font-extrabold text-[#D97706]">{pending}</p>
          <p className="text-sm text-[#64748B]">{t("formsNotAnswered")}</p>
        </ParentCard>

        <ParentCard title={t("approved")}>
          <p className="text-3xl font-extrabold text-[#278052]">{approved}</p>
          <p className="text-sm text-[#64748B]">{t("formsAgreed")}</p>
        </ParentCard>

        <ParentCard title={t("notAgreed")}>
          <p className="text-3xl font-extrabold text-[#DC5555]">{denied}</p>
          <p className="text-sm text-[#64748B]">{t("formsNotAgreed")}</p>
        </ParentCard>
      </div>

      <div className="mt-5">
        <ParentCard title={t("formsList")}>
          {loading ? (
            <p className="text-sm text-gray-500">{L("Sedang memuatkan…", "Loading…")}</p>
          ) : error ? (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
          ) : forms.length === 0 ? (
            <EmptyState text={t("noConsentForms")} />
          ) : (
            <ul className="flex flex-col gap-3">
              {forms.map((form) => (
                <li
                  key={form.id}
                  className="rounded-xl border border-[#E9E5F2] bg-white p-4"
                >
                  <p className="m-0 text-sm font-extrabold text-[#1F2937]">{form.title}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {childrenFor(form).map((child) => {
                      const resp = responseMap.get(respondedKey(form.id, child.id));
                      return (
                        <div
                          key={child.id}
                          className="flex items-center gap-2 rounded-lg px-3 py-2"
                          style={{ background: childColor(children.findIndex((c) => c.id === child.id)).bg }}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: childColor(children.findIndex((c) => c.id === child.id)).dot }}
                            aria-hidden="true"
                          />
                          <span
                            className="text-xs font-extrabold"
                            style={{ color: childColor(children.findIndex((c) => c.id === child.id)).fg }}
                          >
                            {child.full_name}
                          </span>
                          {resp ? (
                            <span
                              className={`text-xs font-black ${
                                resp === "Saya benarkan"
                                  ? "text-[#047857]"
                                  : "text-[#B42318]"
                              }`}
                            >
                              {resp === "Saya benarkan"
                                ? L("Saya benarkan", "Consented")
                                : L("Tidak benarkan", "Declined")}
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                setSubmitError(null);
                                setAnswering({ form, child });
                              }}
                              className="rounded-lg bg-[#6D28D9] px-3 py-1.5 text-xs font-black text-white hover:bg-[#5B21B6]"
                            >
                              {L("Jawab", "Answer")}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ParentCard>
      </div>

      {answering && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#1F2937]/50 p-4"
          onClick={() => setAnswering(null)}
        >
          <div
            className="flex max-h-[90dvh] w-full overflow-y-auto max-w-[440px] flex-col gap-4 rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h2 className="m-0 text-xl font-black text-[#1F2937]">
              {answering.form.title}
            </h2>
            <p className="m-0 text-sm font-bold text-[#6B6480]">
              {L("Untuk", "For")}: {answering.child.full_name}
            </p>

            <label className="flex flex-col gap-1.5 text-sm font-black">
              {L("Nama penuh", "Full name")}
              <input
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className="h-11 rounded-xl border-2 border-[#E2E5EC] px-3 text-sm font-bold outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-black">
              {L("No. telefon", "Phone number")}
              <input
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="012-345 6789"
                inputMode="tel"
                className="h-11 rounded-xl border-2 border-[#E2E5EC] px-3 text-sm font-bold outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-black">
              {L("Tandatangan (nama penuh sebagai tandatangan)", "Signature (type your full name)")}
              <input
                value={signaturePath}
                onChange={(e) => setSignaturePath(e.target.value)}
                placeholder={L("Taip nama penuh", "Type your full name")}
                className="h-11 rounded-xl border-2 border-[#E2E5EC] px-3 text-sm font-bold outline-none"
              />
            </label>

            {submitError && (
              <p className="m-0 rounded-xl bg-red-50 p-3 text-sm text-red-600">{submitError}</p>
            )}

            <div className="flex gap-2.5">
              <button
                onClick={() => submitResponse("Saya benarkan")}
                disabled={busyId !== null || parentName.trim() === ""}
                className="h-12 flex-1 rounded-xl bg-[#047857] text-sm font-black text-white disabled:opacity-40"
              >
                {L("Saya benarkan", "I consent")}
              </button>
              <button
                onClick={() => submitResponse("Tidak benarkan")}
                disabled={busyId !== null || parentName.trim() === ""}
                className="h-12 flex-1 rounded-xl bg-[#B42318] text-sm font-black text-white disabled:opacity-40"
              >
                {L("Tidak benarkan", "I do not consent")}
              </button>
            </div>
            <button
              onClick={() => setAnswering(null)}
              className="h-10 rounded-xl border-2 border-[#ECEEF3] text-sm font-black text-[#374151]"
            >
              {L("Batal", "Cancel")}
            </button>
          </div>
        </div>
      )}
    </ParentPageShell>
  );
}
