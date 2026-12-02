import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

async function Status() {
  let message = "Connected";
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("_test").select("count").limit(1);
    if (error && error.code !== "PGRST205") {
      message = `Failed: ${error.message}`;
    }
  } catch (e) {
    message = `Failed: ${e instanceof Error ? e.message : String(e)}`;
  }
  return <p>{message}</p>;
}

export default function TestSupabasePage() {
  return (
    <Suspense>
      <Status />
    </Suspense>
  );
}
