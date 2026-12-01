"use client";

import Image from "next/image";
import { useActionState } from "react";
import {
  ziebazokaLoginAction,
  type ZiebazokaLoginState,
} from "@/app/ziebazoka/actions";

export function ZiebazokaLoginForm() {
  const [state, formAction, pending] = useActionState<
    ZiebazokaLoginState | null,
    FormData
  >(ziebazokaLoginAction, null);

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-border-warm bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Image
            src="/logos/ziebazoka.png"
            alt="Logo Ziebazoka"
            width={36}
            height={44}
            className="h-11 w-auto"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand">
              Akses Khusus Panitia
            </p>
            <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-tight text-navy">
              Panel Ziebazoka
            </h1>
          </div>
        </div>

        <form action={formAction} className="mt-6 space-y-4">
          {state?.error && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-medium text-red-900"
            >
              {state.error}
            </div>
          )}

          <div>
            <label
              htmlFor="ziebazoka-password"
              className="block text-sm font-bold text-navy"
            >
              Password Akses
            </label>
            <input
              id="ziebazoka-password"
              name="password"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              placeholder="Masukkan password admin"
              disabled={pending}
              className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy"
            />
          </div>

          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-navy px-6 text-base font-bold text-white transition-colors hover:bg-navy-soft disabled:opacity-60"
          >
            {pending ? "Memeriksa..." : "Masuk Panel Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}
