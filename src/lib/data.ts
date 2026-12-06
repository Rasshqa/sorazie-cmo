import { cacheLife, cacheTag } from "next/cache";
import {
  FALLBACK_CLASSES,
  FALLBACK_COMPETITIONS,
  isFunrunDeadlinePassed,
} from "./constants";
import { createFormToken } from "./security";
import { createPublicSupabaseClient } from "./supabase/server";
import type {
  ClassItem,
  Competition,
  FunrunStats,
  MatchRow,
  TeamPublic,
} from "./supabase/types";

export async function getCompetitions(): Promise<Competition[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("competitions");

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

export async function getCompetitionBySlug(
  slug: string
): Promise<Competition | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("competitions");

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
  "use cache";
  cacheLife("days");
  cacheTag("classes");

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
  "use cache";
  cacheLife("minutes");
  cacheTag("funrun-stats");

  const defaultStats: FunrunStats = {
    registered: 0,
    quota: 400,
    free_registered: 0,
    free_quota: 200,
    open_registered: 0,
    open_quota: 200,
    is_open: true,
  };

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return { stats: defaultStats, connected: false };
  }

  const { data, error } = await supabase.rpc("funrun_stats");
  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return { stats: defaultStats, connected: true };
  }

  const raw = data[0] as Partial<FunrunStats>;
  const quota = raw.quota ?? 400;
  const freeQuota = raw.free_quota ?? 200;
  const openQuota = raw.open_quota ?? Math.max(0, quota - freeQuota);

  return {
    stats: {
      registered: raw.registered ?? 0,
      quota,
      free_registered: raw.free_registered ?? 0,
      free_quota: freeQuota,
      open_registered: raw.open_registered ?? 0,
      open_quota: openQuota,
      is_open: (raw.is_open ?? true) && !isFunrunDeadlinePassed(),
    },
    connected: true,
  };
}

export async function getMatchesByCompetition(
  competitionId: number
): Promise<MatchRow[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("brackets");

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
  "use cache";
  cacheLife("minutes");
  cacheTag("brackets");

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

export async function getCachedFormToken(): Promise<string> {
  "use cache";
  cacheLife("minutes");
  return createFormToken();
}
