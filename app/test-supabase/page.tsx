import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

function Probe() {
  return <p>Checking…</p>;
}

async function ProbeResult() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("_test").select("count").limit(1);

    if (error && error.code !== "PGRST205") {
      return <p>Failed: {error.message}</p>;
    }

    return <p>Connected</p>;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return <p>Failed: {message}</p>;
  }
}

export default function TestSupabasePage() {
  return (
    <Suspense fallback={<Probe />}>
      <ProbeResult />
    </Suspense>
  );
}
