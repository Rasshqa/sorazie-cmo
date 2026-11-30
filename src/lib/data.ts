import { FALLBACK_CLASSES, FALLBACK_COMPETITIONS } from "./constants";
import { createPublicSupabaseClient } from "./supabase/server";
import type {
  ClassItem,
  Competition,
  FunrunStats,
  MatchRow,
  TeamPublic,
} from "./supabase/types";

export async function getCompetitions(): Promise<Competition[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return FALLBACK_COMPETITIONS;

  const { data, error } = await supabase
    .from("competitions")
    .select("*")
    .order("sort", { ascending: true });

  if (error || !data || data.length === 0) {
    return FALLBACK_COMPETITIONS;
  }

  return data as Competition[];
}

export async function getCompetitionBySlug(slug: string): Promise<Competition | null> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return FALLBACK_COMPETITIONS.find((c) => c.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from("competitions")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    return FALLBACK_COMPETITIONS.find((c) => c.slug === slug) ?? null;
  }

  return data as Competition;
}

export async function getClasses(): Promise<ClassItem[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return FALLBACK_CLASSES;

  const { data, error } = await supabase
    .from("classes")
    .select("*")
    .order("sort", { ascending: true });

  if (error || !data || data.length === 0) {
    return FALLBACK_CLASSES;
  }

  return data as ClassItem[];
}

export async function getFunrunStats(): Promise<{
  stats: FunrunStats;
  connected: boolean;
}> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return {
      stats: { registered: 0, quota: 500, is_open: true },
      connected: false,
    };
  }

  const { data, error } = await supabase.rpc("funrun_stats");
  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return {
      stats: { registered: 0, quota: 500, is_open: true },
      connected: true,
    };
  }

  const row = data[0] as FunrunStats;
  return { stats: row, connected: true };
}

export async function getMatchesByCompetition(competitionId: number): Promise<MatchRow[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("matches")
    .select("*")
    .eq("competition_id", competitionId)
    .order("round", { ascending: true })
    .order("position", { ascending: true });

  if (error || !data) return [];
  return data as MatchRow[];
}

export async function getTeamsPublicByCompetition(
  competitionId: number
): Promise<TeamPublic[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("teams_public")
    .select("*")
    .eq("competition_id", competitionId)
    .order("grade", { ascending: true })
    .order("jurusan", { ascending: true });

  if (error || !data) return [];
  return data as TeamPublic[];
}
