import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

async function SupabaseStatus() {
  // PostgREST errors carry a `code`; the probe table intentionally may not
  // exist (PGRST205), which still proves the connection works.
  let result: { error: { code?: string; message: string } | null } | null = null;
  let thrown: string | null = null;

  try {
    const supabase = await createClient();
    result = await supabase.from("_test").select("count").limit(1);
  } catch (e) {
    thrown = e instanceof Error ? e.message : String(e);
  }

  if (thrown) {
    return <p>Failed: {thrown}</p>;
  }

  if (result?.error && result.error.code !== "PGRST205") {
    return <p>Failed: {result.error.message}</p>;
  }

  return <p>Connected</p>;
}

export default function TestSupabasePage() {
  return (
    <Suspense fallback={<p>Checking Supabase connection...</p>}>
      <SupabaseStatus />
    </Suspense>
  );
}
