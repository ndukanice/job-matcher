"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "../../lib/supabase/server";
import { STATUSES, type Status } from "../../lib/types";

// Server actions can be called directly, so each one checks the user itself.
// Database policies also stop anyone touching another user's rows.
async function requireUser() {
  const { supabase, user } = await getSession();
  if (!supabase || !user) redirect("/login");
  return supabase;
}

export async function updateStatus(formData: FormData) {
  const supabase = await requireUser();
  const status = String(formData.get("status")) as Status;
  if (!STATUSES.includes(status)) throw new Error("Unknown status");

  const { error } = await supabase
    .from("analyses")
    .update({ status })
    .eq("id", String(formData.get("id")));
  if (error) throw new Error("Could not update the status");
  revalidatePath("/history");
}

export async function deleteAnalysis(formData: FormData) {
  const supabase = await requireUser();
  const { error } = await supabase
    .from("analyses")
    .delete()
    .eq("id", String(formData.get("id")));
  if (error) throw new Error("Could not delete the analysis");
  revalidatePath("/history");
}
