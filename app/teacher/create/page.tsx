"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MessageForm } from "../components/MessageForm";

export default function CreateMessagePage() {
  const supabase = createClient();
  const [classId, setClassId] = useState<string | null>(null);
  const [className, setClassName] = useState<string>("");

  useEffect(() => {
    async function loadMyClass() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cls } = await supabase
        .from("classes")
        .select("id, name")
        .eq("teacher_id", user.id)
        .limit(1);
      if (cls && cls.length > 0) {
        setClassId(cls[0].id);
        setClassName(cls[0].name);
      }
    }
    loadMyClass();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="min-w-0 flex-1 px-4 py-6 md:px-7 md:pb-10">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <div>
          <div className="text-sm font-extrabold text-[#5B6475]">
            {className ? `Kelas ${className}` : "Tiada kelas"}
          </div>
          <h1 className="tp-heading m-0 text-3xl font-extrabold">Cipta pesanan</h1>
        </div>

        <MessageForm mode="create" className={className} classId={classId} />
      </div>
    </main>
  );
}
