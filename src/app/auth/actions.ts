"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

export type AuthState = { email?: string; error?: string; message?: string };

// One form, two buttons: "intent" says which was pressed
export async function authenticate(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { email, error: "Enter your email and password." };

  const supabase = await createClient();
  if (!supabase) return { email, error: "Sign-in is not set up on this site." };

  if (formData.get("intent") === "sign-up") {
    // Server actions reject requests whose Origin doesn't match the host
    const origin = (await headers()).get("origin");
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${origin}/auth/confirm` },
    });
    if (error) return { email, error: error.message };
    if (!data.session) {
      return { email, message: "Check your email for a link to confirm your account." };
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { email, error: error.message };
  }

  redirect("/"); // outside any try/catch: redirect works by throwing
}

export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/");
}
