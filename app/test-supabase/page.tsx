import { createClient } from "@/lib/supabase/server";

export default async function TestSupabasePage() {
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
