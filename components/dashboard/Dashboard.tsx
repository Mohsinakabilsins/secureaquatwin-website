"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mark } from "@/components/Chrome";
import { MapView } from "./MapView";
import { draw, fit, type Layer } from "./draw";
import { Panel } from "./Panel";
import { LogView, Reports, Sensors, Timeline } from "./Parts";
import { append, can, Client, firstAlarm, hhmm, K, parseReadings, store, T, type Day, type FileDay, type Incident, type LogEntry, type Net, type Rank, type Release, type User, type Visit } from "./lib";
import { cloudOn, loadLog, loadReports, me, nextRef, openIncident, saveEvent, saveIncident, signOut, watch } from "./cloud";

type Tab = "network" | "sensors" | "reports" | "log";
const TABS: [Tab, string][] = [["network", "Network"], ["sensors", "Sensors"], ["reports", "Reports"], ["log", "Event log"]];
const START = 126;                                                             // the day opens at 10:30, during supply

export default function Dashboard() {
  const router = useRouter(), eng = useRef<Client | null>(null), [user, setUser] = useState<User | null>(null), [tab, setTab] = useState<Tab>("network"), [net, setNet] = useState<Net | null>(null), dist = useRef<Float32Array[]>([]), [say, setSay] = useState("network"), [error, setError] = useState<string | null>(null), [toast, setToast] = useState<string | null>(null);
  const [day, setDay] = useState<Day | null>(null), [off, setOff] = useState<string[]>([]), [on, setOn] = useState<boolean[]>(Array(K).fill(true)), [alarm, setAlarm] = useState(1), [t, setTime] = useState(START), [playing, setPlaying] = useState(false), [layer, setLayer] = useState<Layer>("pressure"), [selected, pick] = useState<number | null>(null), [busy, setBusy] = useState<string | null>("start");
  const [readings, setReadings] = useState<Float32Array | null>(null), [truth, setTruth] = useState<Release | null>(null), [file, setFile] = useState<{ name: string; days: FileDay[]; i: number } | null>(null), [inc, setInc] = useState<Incident | null>(null), [rank, setRank] = useState<Rank | null>(null), [spread, setSpread] = useState<{ node: number; conc: Float32Array } | null>(null), [reports, setReports] = useState<Incident[]>([]), [log, setLog] = useState<LogEntry[]>([]), [open, setOpen] = useState<string | null>(null), logQ = useRef<Promise<LogEntry[]>>(Promise.resolve([])), done = useRef(new Set<string>());

  const note = useCallback((text: string) => { const u = store.get<User | null>("user", null); logQ.current = logQ.current.then((l) => append(l, u?.name ?? "Unknown", text)).then((l) => { setLog(l); if (cloudOn) saveEvent(l[l.length - 1], u?.id).catch(() => {}); else store.set("log", l); return l; }); }, []);
  const tell = useCallback((s: string) => { setToast(s); setTimeout(() => setToast((x) => (x === s ? null : x)), 7000); }, []);
  const fail = useCallback((e: unknown) => { setBusy(null); tell(e instanceof Error ? e.message : String(e)); }, [tell]);

  useEffect(() => {
    let live = true;
    const start = async () => {
      let u = store.get<User | null>("user", null);
      if (cloudOn) { const q = await me().catch(() => null); if (!q) { store.drop("user"); router.replace("/login"); return null; } u = q; store.set("user", q); }
      if (!u) { router.replace("/login"); return null; }
      if (!live) return null; setUser(u);
      if (cloudOn) { const [rep, lg, open] = await Promise.all([loadReports().catch(() => []), loadLog().catch(() => []), openIncident().catch(() => null)]); if (!live) return null; setReports(rep); setLog(lg); logQ.current = Promise.resolve(lg); if (open) { setInc(open); setTime(open.ra); done.current.add("live"); } }
      else { setReports(store.get("reports", [])); const l = store.get<LogEntry[]>("log", []); setLog(l); logQ.current = Promise.resolve(l); }
      return u;
    };
    const stop = cloudOn ? watch((i) => { if (i.status === "closed") setReports((r) => [...r.filter((x) => x.id !== i.id), i]); else setInc((cur) => (cur && cur.id !== i.id ? cur : i)); }, () => { loadLog().then((l) => { setLog(l); logQ.current = Promise.resolve(l); }).catch(() => {}); }) : () => {};
    const c = new Client(); eng.current = c; c.onSay = setSay;
    (async () => { try { if (!(await start())) return; const r = await c.call<{ net: Net; dist: Float32Array[] }>("init"); if (!live) return; dist.current = r.dist; setNet(r.net); setReadings(new Float32Array(T * K)); setSay("day"); const d = await c.call<Day>("day", { off: [] }); if (live) { setDay(d); setBusy(null); c.call("warm", { off: [] }).catch(() => {}); } } catch (e) { if (live) setError((e as Error).message); } })();
    return () => { live = false; c.stop(); stop(); };
  }, [router]);

  /* readings of sensors that work */
  const seen = useMemo(() => { if (!readings) return null; if (on.every(Boolean)) return readings; const y = readings.slice(); for (let q = 0; q < T * K; q++) if (!on[q % K]) y[q] = NaN; return y; }, [readings, on]);
  const first = useMemo(() => (seen ? firstAlarm(seen, on, alarm) : null), [seen, on, alarm]), step = useRef(t); step.current = t;

  const act = useCallback((i: Incident, text: string, more: Partial<Incident> = {}): Incident => { note(`${i.id}: ${text}`); const next = { ...i, ...more, actions: [...i.actions, { minute: step.current * 5, text }] }; if (cloudOn) saveIncident(next, store.get<User | null>("user", null)?.id).catch(() => {}); return next; }, [note]);
  /* a new alert, when the clock reaches the first reading above the limit */
  useEffect(() => {
    if (!first || inc || !seen || !net || t < first.ra) return; const key = `${file?.name ?? "p"}|${file?.i ?? ""}|${first.ra}|${first.k}|${truth?.node ?? ""}|${alarm}`; if (done.current.has(key)) return; done.current.add(key); setPlaying(false); setTime(first.ra); setTab("network"); step.current = first.ra;
    const n = 1 + Math.max(0, ...reports.map((r) => +r.id.split("-")[1] || 0)), v = seen[first.ra * K + first.k], text = `alarm at ${net.monitors[first.k][0]}, ${v.toFixed(1)} mg/L`;
    (async () => {
      const q = cloudOn ? await nextRef().catch(() => n) : n, id = `R-${String(Math.max(q, n)).padStart(3, "0")}`; if (!first) return; note(`${id}: ${text}`);
      const made: Incident = { id, kind: file ? "file" : "practice", from: file ? `${file.name}, ${file.days[file.i].date}` : "practice", sensor: first.k, ra: first.ra, value: v, off, limit: alarm, status: "new", visits: {}, actions: [{ minute: first.ra * 5, text: text[0].toUpperCase() + text.slice(1) }], truth: truth ?? undefined };
      setInc(made); if (cloudOn) saveIncident(made, user?.id).catch((e) => tell(`The alert could not be saved to the team database: ${e.message}`));
    })();
  }, [first, inc, t, seen, net, file, truth, off, alarm, note, reports, user, tell]);

  /* ranking: only the newest request counts */
  const ticket = useRef(0), ready = inc && first && t >= first.ra ? (playing ? first.ra + Math.floor((t - first.ra) / 6) * 6 : t) : -1;
  useEffect(() => { if (ready < 0 || !seen) return; const my = ++ticket.current, h = setTimeout(async () => { setBusy((b) => b ?? "rank"); try { const r = await eng.current!.call<Rank | null>("rank", { y: seen, now: ready, off, alarm, limit: alarm > 1 ? 3 : 0.5 }); if (my === ticket.current) { setRank(r); setBusy((b) => (b === "rank" ? null : b)); } } catch (e) { if (my === ticket.current) fail(e); } }, playing ? 0 : 160); return () => clearTimeout(h); }, [ready, seen, off, alarm, playing, fail]);

  /* junctions the crew has checked drop out, the others share their probability */
  const list = useMemo(() => { if (!rank || !inc) return { top: [] as { node: number; p: number }[], set90: 0 }; const a = Array.from(rank.p, (p, node) => ({ node, p: inc.visits[node] === "clear" ? 0 : p })), s = a.reduce((x, q) => x + q.p, 0) || 1; a.forEach((q) => { q.p /= s; }); a.sort((x, y) => y.p - x.p); let c = 0, n = 0; while (c < 0.9 && n < a.length) c += a[n++].p; return { top: a.slice(0, 10), set90: n }; }, [rank, inc]);

  const reach = useCallback((c: Float32Array, upTo: number) => { const N = net!.nodes.length, hit = new Uint8Array(N); for (let q = 0; q <= upTo; q++) for (let i = 0; i < N; i++) if (c[q * N + i] > 0.5) hit[i] = 1; return net!.houses.reduce((s, h) => s + hit[h[5]], 0); }, [net]);
  const reached = useMemo(() => (spread && net ? reach(spread.conc, t) : null), [spread, t, net, reach]), reachedEnd = useMemo(() => (spread && net ? reach(spread.conc, 288) : null), [spread, net, reach]);
  const showSpread = async (node: number) => { if (!rank) return; setBusy("spread"); try { const [start, dur, strength] = rank.est.subarray(node * 3, node * 3 + 3), conc = await eng.current!.call<Float32Array>("spread", { source: { node, start, dur, strength }, off }); setSpread({ node, conc }); setLayer("spread"); setBusy(null); } catch (e) { fail(e); } };

  useEffect(() => { if (!playing) return; const h = setInterval(() => setTime((x) => { if (x >= 288) { setPlaying(false); return x; } return x + 1; }), 170); return () => clearInterval(h); }, [playing]);
  const setT = (x: number) => { setPlaying(false); setTime(x); };
  const reset = () => { ticket.current++; setInc(null); setRank(null); setSpread(null); setTruth(null); setReadings(new Float32Array(T * K)); setLayer((l) => (l === "spread" ? "pressure" : l)); setPlaying(false); pick(null); };
  const begin = (source: Release, r: Float32Array) => { done.current.clear(); setTruth(source); setReadings(r); const f = firstAlarm(r, on, alarm); setTime(f ? f.ra : Math.ceil(source.start / 5)); note(`Practice alert started`); };
  const practice = async () => { setBusy("practice"); pick(null); try { const r = await eng.current!.call<{ source: Release; readings: Float32Array }>("practice", { off, on }); begin(r.source, r.readings); setBusy(null); } catch (e) { fail(e); } };
  const release = async (node: number) => { setBusy("practice"); try { const m = t * 5, s = net!.supply.find(([, b]) => m < b - 30) ?? net!.supply[0], source = { node, start: Math.max(s[0], Math.min(m, s[1] - 60)), dur: 120, strength: 100 }, r = await eng.current!.call<{ readings: Float32Array }>("drill", { source, off, seed: 1 + Math.floor(Math.random() * 1e6) }); setBusy(null); if (!firstAlarm(r.readings, on, alarm)) return tell(`No working sensor would notice a release at ${net!.nodes[node][0]} from ${hhmm(source.start)}. Try another time or junction.`); pick(null); begin(source, r.readings); } catch (e) { fail(e); } };
  const showDay = (name: string, days: FileDay[], i: number) => { reset(); done.current.clear(); setFile({ name, days, i }); setReadings(days[i].readings); setTime(0); };
  const load = async (f: File) => { try { if (f.size > 40e6) throw new Error("This file is larger than 40 MB. Split it into shorter periods."); const r = parseReadings(await f.text(), net!.monitors.map((m) => m[0])); if (r.tds) setAlarm(5); showDay(f.name, r.days, 0); note(`Readings loaded from ${f.name}: ${r.days.length} day${r.days.length > 1 ? "s" : ""}`); tell(r.tds ? "TDS readings loaded. The alarm limit is now 5 mg/L, because normal TDS changes would pass 1 mg/L often." : `${r.days.length} day${r.days.length > 1 ? "s" : ""} loaded. Press Play.`); } catch (e) { fail(e); } };
  const toggleWell = async (w: string) => { const next = off.includes(w) ? off.filter((x) => x !== w) : [...off, w]; if (next.length > 4) return tell("At least one well has to run."); setBusy("day"); try { const d = await eng.current!.call<Day>("day", { off: next }); setDay(d); setOff(next); note(`Well ${w.slice(3)} set to ${next.includes(w) ? "not running" : "running"}`); setBusy(null); } catch (e) { fail(e); } };
  const visit = (n: number, v: Visit) => { const j = net!.nodes[n][0];
    if (v === "sent" && inc?.truth) {                                          // practice: the crew reports what is really there, 10 minutes later
      const hit = inc.truth.node === n, s = `Crew at ${j}: ${hit ? "source found" : "not the source"}`; setInc((i) => { if (!i) return i; const a = act(i, `Crew sent to ${j}`); note(`${i.id}: ${s}`); return { ...a, visits: { ...i.visits, [n]: hit ? "found" : "clear" }, actions: [...a.actions, { minute: Math.min(1440, step.current * 5 + 10), text: s }] }; }); setT(Math.min(288, t + 2)); tell(hit ? `${s}. You can close the alert.` : `${s}. It has left the list.`); return;
    }
    setInc((i) => i && act(i, { sent: `Crew sent to ${j}`, clear: `${j} checked, not the source`, found: `Source found at ${j}` }[v], { visits: { ...i.visits, [n]: v } })); };
  const close = (reason: string, text: string) => {
    if (!inc || !seen) return; const hot = [...Array(K).keys()].filter((k) => { for (let q = 0; q <= t; q++) if (seen[q * K + k] > alarm) return true; return false; }).slice(0, 4), full: Incident = { ...act(inc, `Closed: ${reason.toLowerCase()}`), status: "closed", reason, note: text, by: `${user!.name}, ${user!.role}`, when: new Date().toISOString(), closedAt: t, top: list.top.map((q) => ({ node: q.node, p: +q.p.toFixed(4) })), set90: list.set90, plots: spread && list.top[0]?.node === spread.node ? reach(spread.conc, t) : undefined, series: Object.fromEntries(hot.map((k) => [k, Array.from({ length: T }, (_, q) => +(Number.isNaN(seen[q * K + k]) ? 0 : seen[q * K + k]).toFixed(2))])) };
    const all = [...reports, full].slice(-40); setReports(all);
    if (cloudOn) saveIncident(full, user!.id).catch((e) => tell(`The report could not be saved to the team database: ${e.message}`)); else if (!store.set("reports", all)) tell("This browser does not allow saving. Print the report now to keep it."); setOpen(full.id); setTab("reports"); const f = file; reset(); if (f) { setReadings(f.days[f.i].readings); setTime(t); } scrollTo(0, 0);
  };
  const reportMap = useCallback((c: HTMLCanvasElement, i: Incident) => { const w = 1500, h = 1000; c.width = w; c.height = h; const y = new Float32Array(T * K); Object.entries(i.series ?? {}).forEach(([k, v]) => v.forEach((x, q) => { y[q * K + +k] = x; })); draw(c.getContext("2d")!, w, h, fit(w, h, 40, 40), { net: net!, day, t: i.closedAt ?? i.ra, layer: "pressure", readings: y, on: Array(K).fill(true), alarm: i.limit, top: (i.top ?? []).slice(0, 5), visits: i.visits, spread: null, selected: null, truth: i.truth?.node ?? null, hover: null }); }, [net, day]);
  const sensorDist = (n: number): [string, number] => { let b = 0; dist.current.forEach((d, k) => { if (d[n] < dist.current[b][n]) b = k; }); return [net!.monitors[b][0], dist.current[b][n]]; };

  if (error) return <main className="grid min-h-svh place-items-center bg-paper px-6"><div className="max-w-md"><h1 className="text-3xl">The dashboard could not start</h1><p className="mt-3">{error}</p><button type="button" onClick={() => location.reload()} className="btn btn-main mt-6">Try again</button></div></main>;
  if (!user || !net) return <main className="grid min-h-svh place-items-center bg-paper px-6" role="status"><div className="w-72"><Mark /><p className="mt-4 text-lg font-semibold">{say === "epanet" ? "Starting EPANET" : say === "day" ? "Calculating today's flows" : "Loading the network"}</p><i className="mt-3 block h-1.5 overflow-hidden rounded-full bg-fog"><b className="block h-full rounded-full bg-teal transition-[width] duration-700" style={{ width: say === "day" ? "85%" : say === "epanet" ? "55%" : "20%" }} /></i></div></main>;
  const fd = file?.days[file.i];
  return (
    <div className={`flex min-h-svh flex-col bg-paper text-base print:block print:min-h-0 ${tab === "network" ? "lg:h-svh" : ""}`}>
      <header className="on-dark sticky top-0 z-30 flex flex-wrap items-center gap-x-6 bg-night px-4 text-white print:hidden lg:flex-nowrap">
        <Link href="/" className="flex min-h-14 items-center gap-2.5 text-[1.05rem] font-bold tracking-tight [&_circle]:fill-[#7fd6d2] [&_path]:stroke-[#7fd6d2]"><Mark />SecureAquaTwin</Link>
        <nav aria-label="Dashboard" className="order-3 -mx-4 flex w-[calc(100%+2rem)] overflow-x-auto border-t border-white/15 px-2 lg:order-none lg:mx-0 lg:w-auto lg:border-0">{TABS.map(([k, n]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => { setTab(k); if (k === "reports") setOpen(null); }} className="relative min-h-12 shrink-0 cursor-pointer px-3.5 font-semibold text-white/80 hover:text-white aria-[current=page]:text-white aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3.5 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-[3px] aria-[current=page]:after:rounded-t aria-[current=page]:after:bg-[#7fd6d2] lg:min-h-14">{n}{k === "network" && inc && <i className="ml-2 inline-block size-2.5 rounded-full bg-spill" aria-label="open alert" />}{k === "reports" && reports.length > 0 && <span className="ml-1.5 text-white/70">{reports.length}</span>}</button>)}</nav>
        <div className="ml-auto flex items-center gap-4 text-[.95rem]"><p className="leading-tight max-sm:sr-only"><b className="font-semibold">{user.name}</b><span className="block text-white/75">{user.role}</span></p><button type="button" onClick={() => { note("Signed out"); logQ.current.then(async () => { if (cloudOn) await signOut().catch(() => {}); store.drop("user"); router.push("/login"); }); }} className="min-h-11 cursor-pointer font-semibold underline underline-offset-4">Sign out</button></div>
      </header>
      {tab === "network" && <main className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_25.5rem]">
        <div className="flex min-h-0 flex-col max-lg:contents"><div className="relative h-[52svh] min-h-80 lg:h-auto lg:min-h-0 lg:flex-1"><MapView scene={{ net, day, t, layer, readings: seen, on, alarm, top: list.top.slice(0, 5), visits: inc?.visits ?? {}, spread: spread?.conc ?? null, selected, truth: null }} setLayer={setLayer} onPick={pick}>{busy && busy !== "rank" && <p role="status" className="absolute bottom-3 right-3 rounded-lg bg-ink px-4 py-2.5 font-semibold text-white">{{ start: "Calculating today's flows", day: "Calculating flows with EPANET", practice: "Releasing a contaminant in EPANET", spread: "Calculating the spread with EPANET" }[busy] ?? "Working"}</p>}</MapView></div>
          <div className="max-lg:sticky max-lg:bottom-0 max-lg:z-20 max-lg:order-last"><Timeline net={net} t={t} setT={setT} playing={playing} setPlaying={setPlaying} alarm={inc ? inc.ra : null} /></div></div>
        <aside aria-label="Details" className="min-h-0 border-rule bg-white lg:overflow-y-auto lg:border-l"><Panel {...{ net, day, t, role: user.role, inc, readings: seen, on, off, fileName: file ? `${file.name}, ${fd!.date}` : null, busy, selected, top: list.top, set90: list.set90, sensorDist, aim: spread?.node ?? null, reached, reachedEnd, ask: () => {}, practice, release, load, dates: file?.days.map((d) => d.date) ?? [], date: file?.i ?? 0, setDate: (i: number) => file && showDay(file.name, file.days, i), unload: () => { reset(); setFile(null); setTime(START); }, toggleWell, ack: () => setInc((i) => i && act(i, "Acknowledged", { status: "ack" })), visit, close, showSpread, pick }} /></aside>
      </main>}
      {tab === "sensors" && <main><Sensors net={net} readings={seen} pressure={(k) => ({ model: day?.pressure[t * net.nodes.length + net.monitors[k][1]] ?? 0, measured: fd ? fd.pressure[t * K + k] : NaN })} on={on} setOn={(k) => { setOn((o) => o.map((x, i) => (i === k ? !x : x))); note(`${net.monitors[k][0]} switched ${on[k] ? "off" : "on"}`); }} now={t} alarm={alarm} setAlarm={(a) => { setAlarm(a); note(`Alarm limit set to ${a} mg/L`); }} edit={can.load(user.role) && !inc} show={(k) => { pick(net.monitors[k][1]); setTab("network"); }} />{inc && <p className="mx-auto max-w-6xl px-5 pb-8 text-slate lg:px-10">Sensors and the alarm limit can be changed when no alert is open.</p>}</main>}
      {tab === "reports" && <main className="print:block"><Reports net={net} list={reports} open={open} setOpen={(id) => { setOpen(id); scrollTo(0, 0); }} map={reportMap} canClear={can.handle(user.role)} clear={cloudOn ? undefined : () => { if (confirm("Delete all reports from this browser? This cannot be undone.")) { setReports([]); store.set("reports", []); note("All reports deleted"); } }} /></main>}
      {tab === "log" && <main><LogView log={log} /></main>}
      {toast && <p role="alert" className="fixed bottom-28 left-1/2 z-40 w-max max-w-[min(34rem,92vw)] -translate-x-1/2 rounded-lg bg-ink px-5 py-3.5 text-base font-semibold leading-snug text-white shadow-2xl print:hidden">{toast}</p>}
    </div>
  );
}
