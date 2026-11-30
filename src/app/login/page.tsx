import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { getStaffSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = {
  title: "Login Panitia & Admin",
};

async function LoginGate() {
  const session = await getStaffSession();
  if (session) {
    redirect(session.staff.role === "admin" ? "/admin" : "/panitia");
  }

  return <LoginForm connected={isSupabaseConfigured()} />;
}

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-border-warm bg-card p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-brand">
          Akses Terbatas
        </p>
        <h1 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-tight text-navy">
          Portal Panitia &amp; Admin
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Masuk untuk memperbarui skor bagan realtime atau merekap data
          pendaftar.
        </p>

        <div className="mt-6">
          <Suspense
            fallback={
              <div className="h-52 animate-pulse rounded-xl bg-surface-alt" />
            }
          >
            <LoginGate />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
