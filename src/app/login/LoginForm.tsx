"use client";

import { useActionState } from "react";
import { authenticate, type AuthState } from "../auth/actions";

const inputStyle =
  "rounded-xl border border-slate-300 bg-white p-3 font-normal text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-indigo-200";

export function LoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(authenticate, {});

  return (
    <form action={action} className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <label className="flex flex-col gap-2 font-semibold">
        Email
        <input name="email" type="email" autoComplete="email" required defaultValue={state.email} className={inputStyle} />
      </label>
      <label className="flex flex-col gap-2 font-semibold">
        Password
        <input name="password" type="password" autoComplete="current-password" required minLength={6} className={inputStyle} />
      </label>

      {state.error && <p role="alert" className="text-rose-700">{state.error}</p>}
      {state.message && <p role="status" className="text-emerald-700">{state.message}</p>}

      <button name="intent" value="sign-in" disabled={pending} className="h-12 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-hover disabled:opacity-60">
        Sign in
      </button>
      <button name="intent" value="sign-up" disabled={pending} className="h-12 rounded-full border border-indigo-200 bg-indigo-50 px-6 font-semibold text-primary hover:bg-indigo-100 disabled:opacity-60">
        Create account
      </button>
    </form>
  );
}
