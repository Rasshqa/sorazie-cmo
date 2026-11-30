import { createAdminSupabaseClient, createServerSupabaseClient } from "./supabase/server";
import type { StaffProfile } from "./supabase/types";

export interface StaffSession {
  userId: string;
  email: string;
  staff: StaffProfile;
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const admin = createAdminSupabaseClient();
  const reader = admin ?? supabase;

  const { data: staff, error: staffError } = await reader
    .from("staff")
    .select("user_id, display_name, role, competition_ids")
    .eq("user_id", user.id)
    .single();

  if (staffError || !staff) return null;

  return {
    userId: user.id,
    email: user.email ?? "",
    staff: staff as StaffProfile,
  };
}
