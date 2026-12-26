"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Chrome";
import netData from "@/lib/network.json";
import { cloudOn, loadLog, me, postEvent, signIn, signUp } from "./cloud";
import { append, store, type LogEntry, type Role, type User } from "./lib";

const ROLES: [Role, string][] = [["Operator", "Handles alerts, sends crews, writes reports"], ["Analyst", "Loads sensor readings, sets wells and sensors"], ["Viewer", "Looks at everything, changes nothing"]];

export default function Login() {
  const router = useRouter(), [name, setName] = useState(""), [role, setRole] = useState<Role>("Operator"), [email, setEmail] = useState(""), [pass, setPass] = useState(""), [mode, setMode] = useState<"in" | "up">("in"), [bad, setBad] = useState<string | null>(null), [busy, setBusy] = useState(false), [said, setSaid] = useState<string | null>(null);
  useEffect(() => { const u = store.get<User | null>("last", null); if (u) { setName(u.name); setRole(u.role); } if (cloudOn) me().then((x) => { if (x) { store.set("user", x); router.replace("/dashboard"); } }).catch(() => {}); }, [router]);

  const after = async (u: User) => { store.set("user", u); store.set("last", u); if (cloudOn) await loadLog().then((l) => postEvent(l, u.name, `Signed in as ${u.role}`, u.id)).catch(() => {}); else store.set("log", await append(store.get<LogEntry[]>("log", []), u.name, `Signed in as ${u.role}`)); router.push("/dashboard"); };
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBad(null);
    if (!cloudOn) { const n = name.trim(); if (!n) return setBad("Enter your name. It goes into the event log and the reports."); return after({ name: n, role }); }
    const n = name.trim(); if (mode === "up" && !n) return setBad("Enter your name.");
    if (!email.trim() || pass.length < 6) return setBad("Enter your work email and a password of at least 6 characters.");
    setBusy(true);
    try { const u = mode === "in" ? await signIn(email.trim(), pass) : await signUp(email.trim(), pass, n); if (u) return after(u); setSaid("Check your email and open the confirmation link, then sign in here."); setMode("in"); }
    catch (x) { setBad(x instanceof Error ? x.message : String(x)); }
    finally { setBusy(false); }
  };
  const field = "mt-2 block min-h-13 w-full rounded-lg border-2 border-ink/80 bg-white px-4 font-normal";
  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12 lg:px-20"><Link href="/" className="flex min-h-12 items-center gap-2.5 self-start text-lg font-bold tracking-tight"><Mark />SecureAquaTwin</Link>
        <form onSubmit={go} noValidate className="my-auto w-full max-w-md py-10">
          <h1 className="text-5xl sm:text-6xl">PDA login</h1><p className="mt-4 text-lg leading-snug">The control-room dashboard for the Hayatabad E‑block water network.</p>
          {cloudOn ? <>
            <div className="mt-8 flex gap-2" role="group" aria-label="Sign in or create an account">{([["in", "Sign in"], ["up", "Create an account"]] as [typeof mode, string][]).map(([k, t]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setMode(k); setBad(null); setSaid(null); }} className="min-h-11 cursor-pointer rounded-lg border-2 border-ink/80 px-4 font-semibold aria-pressed:bg-teal aria-pressed:text-white aria-pressed:border-teal">{t}</button>)}</div>
            {mode === "up" && <label className="mt-6 block font-semibold">Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={40} className={field} /></label>}
            <label className="mt-6 block font-semibold">Work email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={field} /></label>
            <label className="mt-5 block font-semibold">Password<input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} className={field} /></label>
            {mode === "up" && <p className="mt-3 text-base leading-snug text-slate">A new account starts as a Viewer. The project owner sets the role to Operator or Analyst in Supabase.</p>}
          </> : <>
            <label className="mt-9 block font-semibold">Your name<input value={name} onChange={(e) => { setName(e.target.value); setBad(null); }} autoComplete="name" maxLength={40} aria-invalid={!!bad} className={`${field} ${bad ? "!border-alarm" : ""}`} /></label>
            <fieldset className="mt-6"><legend className="font-semibold">Your role</legend><div className="mt-2">{ROLES.map(([r, d]) => <label key={r} className="flex min-h-15 cursor-pointer items-center gap-3.5 border-b border-rule py-2"><input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} className="size-5 shrink-0 accent-teal" /><span className="leading-tight"><b className="font-semibold">{r}</b><span className="block text-base text-slate">{d}</span></span></label>)}</div></fieldset>
          </>}
          {bad && <p role="alert" className="mt-4 text-base font-semibold text-alarm">{bad}</p>}
          {said && <p role="status" className="mt-4 text-base font-semibold text-teal">{said}</p>}
          <button type="submit" disabled={busy} className="btn btn-main mt-8 w-full text-lg disabled:opacity-50">{busy ? "Please wait" : cloudOn ? (mode === "in" ? "Sign in" : "Create the account") : "Open the dashboard"}</button>
          <p className="mt-6 text-base leading-snug text-slate">{cloudOn ? "Alerts, reports and the event log are shared with everyone on the team. This is a UET Peshawar student project, not an official PDA system." : "This version has no password. Anyone with the link can open it, and records stay in this browser. It is a UET Peshawar student project, not an official PDA system."}</p>
        </form></div>
      <div className="relative hidden overflow-hidden bg-night lg:block" aria-hidden="true"><svg viewBox={`-30 -30 ${netData.w + 60} ${netData.h + 60}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full"><path d={(netData.pipes as [number, string][]).map((p) => p[1]).join("")} fill="none" stroke="#2f8d92" strokeWidth="4.5" strokeLinecap="round" /><path d={(netData.pipes as [number, string][]).filter((p) => p[0] >= 6).map((p) => p[1]).join("")} fill="none" stroke="#7fd6d2" strokeWidth="8" strokeLinecap="round" />{(netData.monitors as [string, number, number, number][]).map(([id, x, y]) => <g key={id}><rect x={x - 13} y={y - 13} width="26" height="26" rx="6" fill="#fff" /><rect x={x - 7} y={y - 7} width="14" height="14" rx="3" fill="#0b5d63" /></g>)}</svg></div>
    </main>
  );
}
