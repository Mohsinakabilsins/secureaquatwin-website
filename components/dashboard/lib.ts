"use client";
/** Data types, the worker client, stored records and the readings file of the dashboard. */
export type Net = { size: [number, number]; supply: [number, number][]; nodes: [string, number, number, number, number][]; pipes: [string, number, number, number, number, number, [number, number][]][]; sources: [string, string, number, number, number][]; monitors: [string, number][]; houses: number[][]; context: number[][]; boundary: [number, number][] };
export type Day = { pressure: Float32Array; flow: Float32Array; tank: Float32Array; demand: Float32Array; pumps: Record<string, Float32Array> };
export type Release = { node: number; start: number; dur: number; strength: number };
export type Rank = { ra: number; first: number; p: Float32Array; est: Int16Array };
export type Visit = "sent" | "clear" | "found";
export type Action = { minute: number; text: string };
export type Incident = {
  id: string; kind: "practice" | "file"; from: string; sensor: number; ra: number; value: number; off: string[]; limit: number;
  status: "new" | "ack" | "closed"; visits: Record<number, Visit>; actions: Action[]; truth?: Release; closedAt?: number; reason?: string; note?: string; by?: string; when?: string;
  top?: { node: number; p: number }[]; set90?: number; plots?: number; series?: Record<string, number[]>;
};
export type LogEntry = { n: number; when: string; who: string; text: string; prev: string; hash: string };
export type Role = "Operator" | "Analyst" | "Viewer";
export type User = { name: string; role: Role; id?: string };

export const T = 289, K = 12;
export const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
export const can = { handle: (r: Role) => r === "Operator", load: (r: Role) => r !== "Viewer" };
/** share of 420 test events with the true source in the first 5, by minutes since the alarm (these 12 sensors, held-out EPANET events) */
export const TESTED: [number, number][] = [[0, 29], [30, 54], [60, 62], [120, 62], [360, 68]];
export const tested = (min: number) => TESTED.filter(([m]) => min >= m).at(-1)![1];

export class Client {
  private w: Worker; private n = 0; private wait = new Map<number, [(v: unknown) => void, (e: Error) => void]>(); onSay: (s: string) => void = () => {};
  constructor() {
    this.w = new Worker("/dashboard/worker.mjs", { type: "module" });
    this.w.onmessage = ({ data }) => { if (data.say) return this.onSay(data.say); const p = this.wait.get(data.id); this.wait.delete(data.id); if (data.err) p?.[1](new Error(data.err)); else p?.[0](data.ok); };
    this.w.onerror = () => { this.wait.forEach(([, no]) => no(new Error("The calculation engine could not start. Reload the page, or use an up-to-date Chrome, Edge or Firefox."))); this.wait.clear(); };
  }
  call<R>(fn: string, arg?: unknown): Promise<R> { return new Promise((yes, no) => { const id = ++this.n; this.wait.set(id, [yes as (v: unknown) => void, no]); this.w.postMessage({ id, fn, arg }); }); }
  stop() { this.w.terminate(); }
}

const box = "secureaquatwin-dashboard";
export const store = {
  get<R>(k: string, d: R): R { try { const s = localStorage.getItem(`${box}-${k}`); return s ? (JSON.parse(s) as R) : d; } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem(`${box}-${k}`, JSON.stringify(v)); return true; } catch { return false; } },
  drop(k: string) { try { localStorage.removeItem(`${box}-${k}`); } catch { /* private window */ } },
};

const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const body = (e: Omit<LogEntry, "hash">) => JSON.stringify([e.n, e.when, e.who, e.text, e.prev]);
export async function append(list: LogEntry[], who: string, text: string): Promise<LogEntry[]> { const e = { n: list.length + 1, when: new Date().toISOString(), who, text, prev: list.at(-1)?.hash ?? "0".repeat(64) }; return [...list, { ...e, hash: await sha(body(e)) }]; }
/** 0 when every entry still matches its SHA-256, otherwise the number of the first one that does not */
export async function verify(list: LogEntry[]) { let prev = "0".repeat(64); for (const e of list) { if (e.prev !== prev || (await sha(body(e))) !== e.hash) return e.n; prev = e.hash; } return 0; }

export function firstAlarm(y: Float32Array, on: boolean[], alarm: number): { ra: number; k: number } | null { for (let t = 0; t < T; t++) for (let k = 0; k < K; k++) if (on[k] && y[t * K + k] > alarm) return { ra: t, k }; return null; }
export function save(name: string, text: string, type = "text/csv") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

export type FileDay = { date: string; readings: Float32Array; pressure: Float32Array; last: number };
/** timestamp, sensor, tracer_mg_l or tds_mg_l, optional pressure_m. One row per reading; gaps up to 30 minutes are bridged. */
export function parseReadings(text: string, ids: string[]): { days: FileDay[]; tds: boolean } {
  let head: string[] | null = null, C = { ts: 0, id: 0, tr: 0, td: 0, p: 0 }, n = 0; const raw = new Map<string, number[][]>(), bg: number[][] = ids.map(() => []);
  const num = (s: string | undefined, r: number, c: string) => { if (!s) return NaN; const v = Number(s); if (!Number.isFinite(v)) throw new Error(`Row ${r}: "${s.slice(0, 20)}" in ${c} is not a number.`); return v; };
  text.replace(/^\uFEFF/, "").split(/\r?\n/).forEach((line, i) => {
    const l = line.trim(); if (!l || l[0] === "#") return; const c = l.split(/[,;\t]/).map((s) => s.trim().replace(/^"|"$/g, ""));
    if (!head) { head = c.map((s) => s.toLowerCase()); C = { ts: head.indexOf("timestamp"), id: head.indexOf("sensor"), tr: head.indexOf("tracer_mg_l"), td: head.indexOf("tds_mg_l"), p: head.indexOf("pressure_m") }; if (C.ts < 0 || C.id < 0) throw new Error("The first line needs the columns timestamp and sensor."); if (C.tr < 0 && C.td < 0) throw new Error("Add a column tracer_mg_l or tds_mg_l."); return; }
    const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})/.exec(c[C.ts] ?? ""); if (!m || +m[2] > 23 || +m[3] > 59) throw new Error(`Row ${i + 1}: write the time as 2027-01-15 05:10.`);
    const k = ids.indexOf((c[C.id] ?? "").toUpperCase()); if (k < 0) throw new Error(`Row ${i + 1}: "${(c[C.id] ?? "").slice(0, 20)}" is not one of the sensors ${ids[0]} to ${ids.at(-1)}.`);
    const tr = C.tr < 0 ? NaN : num(c[C.tr], i + 1, "tracer_mg_l"), td = C.td < 0 ? NaN : num(c[C.td], i + 1, "tds_mg_l"), p = C.p < 0 ? NaN : num(c[C.p], i + 1, "pressure_m"); if (Number.isFinite(td)) bg[k].push(td); if (!raw.has(m[1])) raw.set(m[1], []); raw.get(m[1])!.push([k, +m[2] * 60 + +m[3], tr, td, p]); n++;
  });
  if (!n) throw new Error("The file has no readings."); const base = bg.map((a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0));
  const line = (a: number[][], out: Float32Array, k: number) => { a.sort((x, y) => x[0] - y[0]); let j = 0; for (let s = 0; s < T; s++) { const t = s * 5; while (j < a.length - 1 && a[j + 1][0] <= t) j++; const p = a[j], q = a[j + 1]; if (!p || p[0] > t) continue; if (t - p[0] < 5) out[s * K + k] = p[1]; if (q && q[0] - p[0] <= 30) out[s * K + k] = p[1] + ((q[1] - p[1]) * (t - p[0])) / (q[0] - p[0]); } };
  return { tds: C.tr < 0, days: [...raw.keys()].sort().map((date) => { const R = raw.get(date)!, readings = new Float32Array(T * K).fill(NaN), pressure = new Float32Array(T * K).fill(NaN); let last = 0; ids.forEach((_, k) => { const A: number[][] = [], B: number[][] = []; for (const [q, t, tr, td, p] of R) { if (q !== k) continue; const v = Number.isFinite(tr) ? tr : Number.isFinite(td) ? Math.max(0, td - base[k]) : NaN; if (Number.isFinite(v)) A.push([t, v]); if (Number.isFinite(p)) B.push([t, p]); last = Math.max(last, t); } line(A, readings, k); line(B, pressure, k); }); return { date, readings, pressure, last }; }) };
}
