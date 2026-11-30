"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/login/actions";

export function LoginForm({ connected }: { connected: boolean }) {
  const [state, formAction, pending] = useActionState<LoginState | null, FormData>(
    loginAction,
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      {!connected && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          Supabase belum terhubung di <code>.env.local</code>. Setelah proyek
          Supabase diisi, buat akun panitia/admin di Supabase Auth lalu
          daftarkan <code>user_id</code>-nya ke tabel <code>staff</code>.
        </div>
      )}

      {state?.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-medium text-red-900"
        >
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-sm font-bold text-navy">
          Email Panitia / Admin
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="panitia@smkn1cianjur.sch.id"
          disabled={pending}
          className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-bold text-navy">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          disabled={pending}
          className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-navy px-6 text-base font-bold text-white transition-colors hover:bg-navy-soft disabled:opacity-60"
      >
        {pending ? "Memeriksa Akun..." : "Masuk ke Portal"}
      </button>
    </form>
  );
}
