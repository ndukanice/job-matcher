import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { supabaseConfig } from "../../../lib/supabase/config";

// Postgres's code for "permission denied"
const DENIED = "42501";

// Vercel calls this once a day (see vercel.json). Supabase pauses free
// projects that are not used for a week, so this makes one small request.
export async function GET() {
  await connection(); // run on every request, never at build time
  const config = supabaseConfig();
  if (!config) return Response.json({ ok: false }, { status: 503 });

  const supabase = createClient(config.url, config.key, { auth: { persistSession: false } });
  const { error } = await supabase.from("analyses").select("id").limit(1);

  // Visitors may not read this table, so being refused is the expected answer:
  // it proves the database is awake without opening up anyone's data.
  if (error && error.code !== DENIED) {
    console.error("[keep-alive]", error.message);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true });
}
