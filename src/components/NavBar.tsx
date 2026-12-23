import Link from "next/link";
import { signOut } from "../app/auth/actions";
import { getSession } from "../lib/supabase/server";

export async function NavBar() {
  const { supabase, user } = await getSession();
  if (!supabase) return null;

  return (
    <nav className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-6 pt-6 text-sm font-medium text-primary">
      <Link href="/">New analysis</Link>
      {user ? (
        <div className="flex items-center gap-4">
          <Link href="/history">History</Link>
          <span className="font-normal text-slate-500">{user.email}</span>
          <form action={signOut}>
            <button className="rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 hover:bg-indigo-100">
              Sign out
            </button>
          </form>
        </div>
      ) : (
        <Link href="/login">Sign in</Link>
      )}
    </nav>
  );
}
