"use client";

import { useCallback, useRef, useState } from "react";
import type { StudentRow } from "@/lib/teacher/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface ReminderState {
  /** Student names the teacher has already invited this session. */
  invited: Set<string>;
  toast: string | null;
}

const REGISTERED_PILL = { background: "#E2F7EA", color: "#047857" } as const;
const UNREGISTERED_PILL = { background: "#FFF2D1", color: "#8A4B08" } as const;
const INVITE_OFF = { background: "#1F2937", color: "#fff" } as const;
const INVITE_ON = { background: "#E2F7EA", color: "#047857" } as const;

export function RosterTable({ rows }: { rows: StudentRow[] }) {
  const { t } = useLanguage();
  const [state, setState] = useState<ReminderState>({
    invited: new Set(),
    toast: null,
  });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const invite = useCallback((row: StudentRow) => {
    setState((prev) => {
      if (prev.invited.has(row.name)) return prev;
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => {
        setState((p) => ({ ...p, toast: null }));
      }, 2600);
      return {
        invited: new Set(prev.invited).add(row.name),
        toast: linkToast(row.parentName, t),
      };
    });
  }, [t]);

  return (
    <>
      <div className="overflow-x-auto rounded-[22px] border-2 border-[#ECEEF3]">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#FBFCFE] text-left text-xs font-black text-[#5B6475]">
              <th className="px-4 py-3.5">{t("tStudentsCol")}</th>
              <th className="px-4 py-3.5">{t("tParentsCol")}</th>
              <th className="px-4 py-3.5">{t("tAccountCol")}</th>
              <th className="px-4 py-3.5">{t("tReadsWeekCol")}</th>
              <th className="px-4 py-3.5"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const invited = state.invited.has(row.name);
              return (
                <tr key={row.name} className="border-t-2 border-[#F3F5F9]">
                  <td className="px-4 py-2.5 font-black">{row.name}</td>
                  <td className="px-4 py-2.5 font-bold">
                    {row.registered ? t("tRegistered") : "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-black"
                      style={
                        row.registered
                          ? REGISTERED_PILL
                          : UNREGISTERED_PILL
                      }
                    >
                      {row.registered ? t("tRegistered") : t("tNotRegistered")}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-extrabold">
                    {row.readsThisWeek}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {!row.registered && (
                      <button
                        type="button"
                        onClick={() => invite(row)}
                        disabled={invited}
                        aria-disabled={invited}
                        className="h-9 rounded-[10px] px-3 text-[13px] font-black"
                        style={invited ? INVITE_ON : INVITE_OFF}
                      >
                        {invited ? t("tCodeSent") : t("tSendLinkCode")}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-[13px] font-extrabold text-[#5B6475]">
        {t("tShowing").replace("{shown}", String(Math.min(rows.length, 10))).replace("{total}", String(rows.length))}
      </p>

      {state.toast && (
        <div
          role="status"
          className="tp-in fixed bottom-7 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-[#1F2937] px-4.5 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(17,24,39,0.25)]"
        >
          {state.toast}
        </div>
      )}
    </>
  );
}


/** "Join code sent to {name}" / BM equivalent. */
function linkToast(name: string, t: (k: "tLinkSentTo") => string) {
  return t("tLinkSentTo").replace("{name}", name);
}
