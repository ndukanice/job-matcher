import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

// A Supabase client that acts as the signed-in user, or null if not configured
export async function createClient() {
  const config = supabaseConfig();
  if (!config) return null;
  const cookieStore = await cookies();

  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies; src/proxy.ts refreshes them
        }
      },
    },
  });
}

// The client plus the verified user. getClaims checks the token's signature.
export async function getSession() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, user: null };

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const user = claims ? { id: claims.sub, email: claims.email } : null;
  return { supabase, user };
}
