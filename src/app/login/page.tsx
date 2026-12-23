import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "../../lib/supabase/server";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in | AI Job Matcher" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { supabase, user } = await getSession();
  if (user) redirect("/history");
  const { error } = await searchParams;

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Sign in</h1>
      <p className="mt-2 text-slate-600">Save your analyses and track your applications.</p>

      {error === "confirm" && (
        <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
          That link could not sign you in. If you have already confirmed your email, sign in below.
        </p>
      )}
      {supabase ? (
        <LoginForm />
      ) : (
        <p className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          Sign-in is not set up on this site.
        </p>
      )}
    </main>
  );
}
