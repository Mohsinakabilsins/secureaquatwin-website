"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Chrome";
import netData from "@/lib/network.json";
import { append, store, type LogEntry, type Role, type User } from "./lib";

const ROLES: [Role, string][] = [["Operator", "Handles alerts, sends crews, writes reports"], ["Analyst", "Loads sensor readings, sets wells and sensors"], ["Viewer", "Looks at everything, changes nothing"]];
export default function Login() {
  const router = useRouter(), [name, setName] = useState(""), [role, setRole] = useState<Role>("Operator"), [bad, setBad] = useState(false); useEffect(() => { const u = store.get<User | null>("last", null); if (u) { setName(u.name); setRole(u.role); } }, []);
  const go = async (e: React.FormEvent) => { e.preventDefault(); const n = name.trim(); if (!n) return setBad(true); const u = { name: n, role }; store.set("user", u); store.set("last", u); store.set("log", await append(store.get<LogEntry[]>("log", []), n, `Signed in as ${role}`)); router.push("/dashboard"); };
  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12 lg:px-20"><Link href="/" className="flex min-h-12 items-center gap-2.5 self-start text-lg font-bold tracking-tight"><Mark />SecureAquaTwin</Link>
        <form onSubmit={go} noValidate className="my-auto w-full max-w-md py-10"><h1 className="text-5xl sm:text-6xl">PDA login</h1><p className="mt-4 text-lg leading-snug">The control-room dashboard for the Hayatabad E‑block water network.</p>
          <label className="mt-9 block font-semibold">Your name<input value={name} onChange={(e) => { setName(e.target.value); setBad(false); }} autoComplete="name" maxLength={40} aria-invalid={bad} aria-describedby={bad ? "name-error" : undefined} className={`mt-2 block min-h-13 w-full rounded-lg border-2 bg-white px-4 font-normal ${bad ? "border-alarm" : "border-ink/80"}`} /></label>{bad && <p id="name-error" className="mt-1.5 text-base font-semibold text-alarm">Enter your name. It goes into the event log and the reports.</p>}
          <fieldset className="mt-6"><legend className="font-semibold">Your role</legend><div className="mt-2">{ROLES.map(([r, d]) => <label key={r} className="flex min-h-15 cursor-pointer items-center gap-3.5 border-b border-rule py-2"><input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} className="size-5 shrink-0 accent-teal" /><span className="leading-tight"><b className="font-semibold">{r}</b><span className="block text-base text-slate">{d}</span></span></label>)}</div></fieldset>
          <button type="submit" className="btn btn-main mt-8 w-full text-lg">Open the dashboard</button>
          <p className="mt-6 text-base leading-snug text-slate">This version has no password. Anyone with the link can open it, and records stay in this browser. It is a UET Peshawar student project, not an official PDA system.</p></form></div>
      <div className="relative hidden overflow-hidden bg-night lg:block" aria-hidden="true"><svg viewBox={`-30 -30 ${netData.w + 60} ${netData.h + 60}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full"><path d={(netData.pipes as [number, string][]).map((p) => p[1]).join("")} fill="none" stroke="#2f8d92" strokeWidth="4.5" strokeLinecap="round" /><path d={(netData.pipes as [number, string][]).filter((p) => p[0] >= 6).map((p) => p[1]).join("")} fill="none" stroke="#7fd6d2" strokeWidth="8" strokeLinecap="round" />{(netData.monitors as [string, number, number, number][]).map(([id, x, y]) => <g key={id}><rect x={x - 13} y={y - 13} width="26" height="26" rx="6" fill="#fff" /><rect x={x - 7} y={y - 7} width="14" height="14" rx="3" fill="#0b5d63" /></g>)}</svg></div>
    </main>
  );
}
