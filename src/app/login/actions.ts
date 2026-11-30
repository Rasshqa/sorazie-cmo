"use server";

import { redirect } from "next/navigation";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";

export interface LoginState {
  error?: string;
}

export async function loginAction(
  _prev: LoginState | null,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email dan password wajib diisi." };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { error: "Supabase belum dikonfigurasi di .env.local." };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "Email atau password salah." };
  }

  const admin = createAdminSupabaseClient();
  const reader = admin ?? supabase;
  const { data: staff } = await reader
    .from("staff")
    .select("role")
    .eq("user_id", data.user.id)
    .single();

  if (!staff) {
    await supabase.auth.signOut();
    return {
      error: "Akun ini belum terdaftar sebagai panitia atau admin di tabel staff.",
    };
  }

  if (staff.role === "admin") {
    redirect("/admin");
  }
  redirect("/panitia");
}

export async function logoutAction() {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect("/login");
}
