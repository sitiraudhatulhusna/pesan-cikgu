"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { MessageCategory, MessagePriority } from "@/lib/types";
import { MessageForm } from "../../../components/MessageForm";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useL } from "@/lib/i18n/useL";

/**
 * Edit pesanan — same form as Cipta pesanan, pre-filled from the message.
 * Access is enforced again by update_my_message() server-side (sender or admin).
 */
export default function EditMessagePage() {
  const { t } = useLanguage();
  const L = useL();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "error"; message: string }
    | {
        status: "ready";
        values: {
          category: MessageCategory;
          priority: MessagePriority;
          title: string;
          body: string;
          deadline: string;
          checklistText: string;
          requiresConsent: boolean;
        };
        classId: string | null;
        className: string | null;
        consentLocked: boolean;
      }
  >({ status: "loading" });

  useEffect(() => {
    async function load() {
      const id = params?.id;
      if (!id) {
        setState({ status: "error", message: t("tNotFoundMsg") });
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setState({ status: "error", message: L("Sila log masuk.", "Please log in.") });
        return;
      }

      const { data: msg, error: msgError } = await supabase
        .from("messages")
        .select(
          "id, title, body, category, priority, deadline, checklist, requires_consent, class_id, sender_id, classes(name)"
        )
        .eq("id", id)
        .is("deleted_at", null)
        .single();

      if (msgError || !msg) {
        setState({
          status: "error",
          message: t("tNotFoundDeleted"),
        });
        return;
      }

      // Only the sender (or admin) may edit — hidden in the UI and enforced
      // again server-side by update_my_message().
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      const isAdmin = profile?.role === "admin";
      if (msg.sender_id !== user.id && !isAdmin) {
        setState({
          status: "error",
          message: t("tNotAllowed"),
        });
        return;
      }

      // Consent form already answered → consent cannot be turned off.
      let consentLocked = false;
      if (msg.requires_consent) {
        const { data: form } = await supabase
          .from("consent_forms")
          .select("id")
          .eq("message_id", id);
        const formIds = (form ?? []).map((f) => f.id);
        if (formIds.length > 0) {
          const { count } = await supabase
            .from("consent_responses")
            .select("id", { count: "exact", head: true })
            .in("form_id", formIds);
          consentLocked = (count ?? 0) > 0;
        }
      }

      const cls = msg.classes as unknown as
        | { name?: string }
        | { name?: string }[]
        | null;
      const className = Array.isArray(cls)
        ? (cls[0]?.name ?? null)
        : (cls?.name ?? null);

      setState({
        status: "ready",
        values: {
          category: (msg.category as MessageCategory) ?? "Announcement",
          priority: (msg.priority as MessagePriority) ?? "normal",
          title: msg.title ?? "",
          body: msg.body ?? "",
          deadline: (msg.deadline as string | null) ?? "",
          checklistText: Array.isArray(msg.checklist)
            ? (msg.checklist as string[]).join("\n")
            : "",
          requiresConsent: Boolean(msg.requires_consent),
        },
        classId: (msg.class_id as string | null) ?? null,
        className,
        consentLocked,
      });
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.id]);

  if (state.status === "loading") {
    return (
      <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
          <div className="h-9 w-56 animate-pulse rounded bg-[#ECEEF3]" />
          <div className="h-96 w-full animate-pulse rounded-3xl bg-[#ECEEF3]" />
        </div>
      </main>
    );
  }

  if (state.status === "error") {
    return (
      <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4">
          <h1 className="tp-heading m-0 text-3xl font-extrabold">{t("tEditPost")}</h1>
          <div className="rounded-3xl border-2 border-[#FFE4DE] bg-[#FFF5F3] p-6 font-bold text-[#B42318]">
            {state.message}
          </div>
          <button
            onClick={() => router.push("/teacher/posts")}
            className="h-[46px] self-start rounded-2xl border-2 border-[#E2E5EC] bg-white px-[18px] text-[15px] font-black text-[#1F2937]"
          >
            {t("tBackToPosts")}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">
            {state.className ? `${t("tClassLabel")} ${state.className}` : t("tNoClass")}
          </div>
          <h1 className="tp-heading m-0 text-3xl font-extrabold">{t("tEditPost")}</h1>
          <p className="mt-1 text-[13px] font-bold text-[#5B6475]">
            {t("tEditHint")}
          </p>
        </div>

        <MessageForm
          mode="edit"
          messageId={params.id}
          initial={state.values}
          className={state.className}
          classId={state.classId}
          consentLocked={state.consentLocked}
        />
      </div>
    </main>
  );
}
