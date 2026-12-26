"use client";
/** Supabase: sign-in, shared incidents, reports and event log. Without the two settings below the dashboard still runs, keeping records in this browser only. */
import { createClient, type SupabaseClient, type User as AuthUser } from "@supabase/supabase-js";
import type { Incident, LogEntry, Role, User } from "./lib";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_KEY;
export const cloudOn = !!(url && key);
let client: SupabaseClient | null = null;
export const db = () => (cloudOn ? (client ??= createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } })) : null);

export type Member = { id: string; name: string; role: Role };
const asUser = (m: Member): User => ({ name: m.name, role: m.role, id: m.id });

/** the signed-in person, with the role the owner gave them in the staff table */
export async function me(): Promise<User | null> {
  const s = db(); if (!s) return null;
  const { data } = await s.auth.getUser(); const u = data.user as AuthUser | null; if (!u) return null;
  const { data: row } = await s.from("staff").select("id,name,role").eq("id", u.id).maybeSingle();
  return asUser({ id: u.id, name: row?.name || (u.user_metadata?.name as string) || u.email?.split("@")[0] || "", role: (row?.role as Role) ?? "Viewer" });
}

export async function signIn(email: string, password: string) { const s = db()!; const { error } = await s.auth.signInWithPassword({ email, password }); if (error) throw new Error(error.message === "Invalid login credentials" ? "That email and password do not match an account." : error.message); return me(); }
export async function signUp(email: string, password: string, name: string) {
  const s = db()!; const { data, error } = await s.auth.signUp({ email, password, options: { data: { name } } }); if (error) throw new Error(error.message);
  if (!data.session) return null;                                                    // the project asks for email confirmation
  return me();
}
export async function signOut() { await db()?.auth.signOut(); }

/* ---- incidents ---- */
const toRow = (i: Incident, who?: string) => ({ ref: i.id, kind: i.kind, source_name: i.from, sensor: i.sensor, alarm_step: i.ra, value: i.value, wells_off: i.off, alarm_limit: i.limit, status: i.status, visits: i.visits, actions: i.actions, truth: i.truth ?? null, top: i.top ?? null, set90: i.set90 ?? null, plots: i.plots ?? null, series: i.series ?? null, reason: i.reason ?? null, note: i.note ?? null, closed_step: i.closedAt ?? null, closed_by_name: i.by ?? who ?? null, closed_at: i.when ?? null });
type Row = ReturnType<typeof toRow> & { id: string; created_at: string };
const fromRow = (r: Row): Incident => ({ id: r.ref, kind: r.kind, from: r.source_name, sensor: r.sensor, ra: r.alarm_step, value: r.value, off: r.wells_off ?? [], limit: r.alarm_limit, status: r.status, visits: r.visits ?? {}, actions: r.actions ?? [], truth: r.truth ?? undefined, top: r.top ?? undefined, set90: r.set90 ?? undefined, plots: r.plots ?? undefined, series: r.series ?? undefined, reason: r.reason ?? undefined, note: r.note ?? undefined, closedAt: r.closed_step ?? undefined, by: r.closed_by_name ?? undefined, when: r.closed_at ?? undefined });

export async function saveIncident(i: Incident, uid?: string) { const s = db(); if (!s) return; const { error } = await s.from("incidents").upsert({ ...toRow(i), ...(i.status === "closed" ? { closed_by: uid ?? null } : { opened_by: uid ?? null }) }, { onConflict: "ref" }); if (error) throw new Error(error.message); }
export async function loadReports(): Promise<Incident[]> { const s = db(); if (!s) return []; const { data, error } = await s.from("incidents").select("*").eq("status", "closed").order("created_at", { ascending: true }).limit(200); if (error) throw new Error(error.message); return (data as Row[]).map(fromRow); }
export async function openIncident(): Promise<Incident | null> { const s = db(); if (!s) return null; const { data } = await s.from("incidents").select("*").neq("status", "closed").order("created_at", { ascending: false }).limit(1); const r = (data as Row[] | null)?.[0]; return r ? fromRow(r) : null; }
export async function nextRef(): Promise<number> { const s = db(); if (!s) return 0; const { data } = await s.from("incidents").select("ref").order("ref", { ascending: false }).limit(1); const r = (data as { ref: string }[] | null)?.[0]; return r ? (+r.ref.split("-")[1] || 0) + 1 : 1; }

/* ---- event log ---- */
export async function loadLog(): Promise<LogEntry[]> { const s = db(); if (!s) return []; const { data, error } = await s.from("events").select("*").order("n", { ascending: true }).limit(2000); if (error) throw new Error(error.message); return (data as { n: number; at: string; who: string; text: string; prev: string; hash: string }[]).map((e) => ({ n: e.n, when: e.at, who: e.who, text: e.text, prev: e.prev, hash: e.hash })); }
export async function saveEvent(e: LogEntry, uid?: string) { const s = db(); if (!s) return; await s.from("events").insert({ who: e.who, who_id: uid ?? null, text: e.text, prev: e.prev, hash: e.hash, at: e.when }); }

/** calls back when anyone adds or changes an incident, or writes to the log */
export function watch(onIncident: (i: Incident) => void, onLog: () => void) {
  const s = db(); if (!s) return () => {};
  const ch = s.channel("dashboard").on("postgres_changes", { event: "*", schema: "public", table: "incidents" }, (p) => onIncident(fromRow(p.new as Row))).on("postgres_changes", { event: "INSERT", schema: "public", table: "events" }, onLog).subscribe();
  return () => { s.removeChannel(ch); };
}
