"use client";
/** Supabase: sign-in, shared incidents, reports and event log. Without the two settings below the dashboard still runs, keeping records in this browser only. */
import { createClient, type SupabaseClient, type User as AuthUser } from "@supabase/supabase-js";
import { append, type Incident, type LogEntry, type Role, type User } from "./lib";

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
const toRow = (i: Incident) => ({ ref: i.id, kind: i.kind, source_name: i.from, sensor: i.sensor, alarm_step: i.ra, value: i.value, wells_off: i.off, alarm_limit: i.limit, status: i.status, visits: i.visits, actions: i.actions, truth: i.truth ?? null, top: i.top ?? null, set90: i.set90 ?? null, plots: i.plots ?? null, series: i.series ?? null, reason: i.reason ?? null, note: i.note ?? null, closed_step: i.closedAt ?? null, closed_by_name: i.by ?? null, closed_at: i.when ?? null });
type Row = ReturnType<typeof toRow> & { id: string; created_at: string };
const fromRow = (r: Row): Incident => ({ id: r.ref, kind: r.kind, from: r.source_name, sensor: r.sensor, ra: r.alarm_step, value: r.value, off: r.wells_off ?? [], limit: r.alarm_limit, status: r.status, visits: r.visits ?? {}, actions: r.actions ?? [], truth: r.truth ?? undefined, top: r.top ?? undefined, set90: r.set90 ?? undefined, plots: r.plots ?? undefined, series: r.series ?? undefined, reason: r.reason ?? undefined, note: r.note ?? undefined, closedAt: r.closed_step ?? undefined, by: r.closed_by_name ?? undefined, when: r.closed_at ?? undefined });
const TAKEN = "23505";                                                         // Postgres: this unique value exists already

const refNo = (n: number) => `R-${String(n).padStart(3, "0")}`;
/** stores a new alert under the next free number and returns it with that number */
export async function createIncident(i: Incident, uid?: string): Promise<Incident> {
  const s = db()!; const { data } = await s.from("incidents").select("ref").order("created_at", { ascending: false }).limit(1); let n = (+((data as { ref: string }[] | null)?.[0]?.ref.split("-")[1] ?? 0) || 0) + 1;
  for (let k = 0; k < 20; k++, n++) { const made = { ...i, id: refNo(n) }, { error } = await s.from("incidents").insert({ ...toRow(made), opened_by: uid ?? null }); if (!error) return made; if (error.code !== TAKEN) throw new Error(error.message); }
  throw new Error("no free alert number was found");
}
let line: Promise<unknown> = Promise.resolve();
/** changes are sent one after the other, so an older state never lands on top of a newer one */
export function saveIncident(i: Incident, uid?: string): Promise<void> {
  const job = line.then(async () => { const { ref, ...row } = toRow(i), { data, error } = await db()!.from("incidents").update({ ...row, ...(i.status === "closed" ? { closed_by: uid ?? null } : {}) }).eq("ref", ref).neq("status", "closed").select("ref"); if (error) throw new Error(error.message); if (!data?.length) throw new Error("your role does not allow it, or someone else has closed this alert"); });
  line = job.catch(() => {}); return job;
}
export async function loadReports(): Promise<Incident[]> { const s = db(); if (!s) return []; const { data, error } = await s.from("incidents").select("*").eq("status", "closed").order("created_at", { ascending: false }).limit(200); if (error) throw new Error(error.message); return (data as Row[]).map(fromRow).reverse(); }
export async function openIncident(): Promise<Incident | null> { const s = db(); if (!s) return null; const { data, error } = await s.from("incidents").select("*").neq("status", "closed").order("created_at", { ascending: false }).limit(1); if (error) throw new Error(error.message); const r = (data as Row[])[0]; return r ? fromRow(r) : null; }

/* ---- event log ---- */
type EventRow = { at: string; who: string; text: string; prev: string; hash: string };
export async function loadLog(): Promise<LogEntry[]> {
  const s = db(), rows: EventRow[] = []; if (!s) return [];
  for (let from = 0; ; from += 1000) { const { data, error } = await s.from("events").select("at,who,text,prev,hash").order("n", { ascending: true }).range(from, from + 999); if (error) throw new Error(error.message); rows.push(...(data as EventRow[])); if (data.length < 1000) break; }
  return rows.map((e, i) => ({ n: i + 1, when: new Date(e.at).toISOString(), who: e.who, text: e.text, prev: e.prev, hash: e.hash }));   // number and time exactly as they were hashed
}
/** adds an entry after the newest one. If somebody else was first, reads the log again and links to their entry instead. */
export async function postEvent(list: LogEntry[], who: string, text: string, uid?: string): Promise<LogEntry[]> {
  for (let k = 0; k < 8; k++) { const next = await append(list, who, text), e = next[next.length - 1], { error } = await db()!.from("events").insert({ who, who_id: uid ?? null, text, prev: e.prev, hash: e.hash, at: e.when }); if (!error) return next; if (error.code !== TAKEN) throw new Error(error.message); list = await loadLog(); }
  throw new Error("the log is busy");
}

/** calls back when anyone adds or changes an incident, or writes to the log */
export function watch(onIncident: (i: Incident) => void, onLog: () => void) {
  const s = db(); if (!s) return () => {};
  const ch = s.channel("dashboard").on("postgres_changes", { event: "*", schema: "public", table: "incidents" }, async (p) => { const ref = (p.new as Partial<Row>).ref; if (!ref) return; const { data } = await s.from("incidents").select("*").eq("ref", ref).maybeSingle(); if (data) onIncident(fromRow(data as Row)); }).on("postgres_changes", { event: "INSERT", schema: "public", table: "events" }, onLog).subscribe();
  return () => { s.removeChannel(ch); };
}
