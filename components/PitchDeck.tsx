"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { audience, facts, hero, how, pitch, problem, results, roadmap, site, team } from "@/lib/content";
import { NetworkMap } from "./NetworkMap";
import { ResultsChart } from "./Results";
import { TwinFrame } from "./TwinFrame";

const H = ({ children }: { children: React.ReactNode }) => <h1 className="max-w-[14ch] text-[clamp(2.2rem,4.9vw,4.75rem)] leading-none tracking-[-.035em]">{children}</h1>;
const Board = ({ src, alt }: { src: string; alt: string }) => <div className="relative aspect-[1582/932] w-full lg:absolute lg:-bottom-[6%] lg:-right-[7%] lg:w-[min(62vw,112svh)]"><Image src={src} alt={alt} fill priority sizes="70vw" /></div>;

const slides: { name: string; bg: string; dark?: boolean; body: React.ReactNode }[] = [
  { name: "Problem", bg: "bg-mist", body: <><Board src="/images/board-contaminated.webp" alt="3D model of the E-block with contaminated blocks in red" /><div className="relative"><H>{problem.title}</H><p className="mt-6 max-w-[30ch] text-xl leading-snug">{problem.text}</p></div></> },
  { name: "Solution", bg: "bg-mist", body: <><Board src="/images/board-clear.webp" alt="3D model of the E-block water network" /><div className="relative"><H>{hero.title}</H><p className="mt-6 max-w-[30ch] text-xl leading-snug">{hero.text}</p><dl className="mt-8 grid max-w-sm grid-cols-3 gap-x-6 gap-y-3">{facts.slice(0, 3).map((f) => <div key={f.label} className="flex flex-col-reverse"><dt className="text-base">{f.label}</dt><dd className="whitespace-nowrap text-3xl font-bold">{f.value}</dd></div>)}</dl></div></> },
  { name: "Live demo", bg: "bg-teal text-white", dark: true, body: <div className="-mt-4"><h1 className="mb-5 text-3xl sm:text-4xl">Live demo</h1><TwinFrame /></div> },
  { name: "How it works", bg: "bg-paper", body: <div className="grid h-full items-center gap-10 lg:grid-cols-[1fr_1.1fr]"><div><H>{how.title}</H><ol className="mt-8 grid gap-3">{how.steps.map((s, i) => <li key={s.title} className="grid grid-cols-[2rem_1fr] text-xl font-semibold lg:text-2xl"><span className="text-teal">{i + 1}</span>{s.title}</li>)}</ol></div><div className="h-[45svh] lg:h-[70svh]"><NetworkMap step={3} /></div></div> },
  { name: "Results", bg: "bg-[#e7eef0]", body: <div><h1 className="mb-8 max-w-[24ch] text-3xl sm:text-4xl lg:text-5xl">{results.title}</h1><ResultsChart /></div> },
  { name: "Who it is for", bg: "bg-paper", body: <div><H>{audience.title}</H><ul className="mt-12 grid gap-10 lg:grid-cols-3">{audience.list.map((a) => <li key={a.name}><h2 className="text-3xl">{a.name}</h2><p className="mt-3 max-w-[36ch] text-xl leading-snug">{a.text}</p></li>)}</ul></div> },
  { name: "Roadmap", bg: "bg-paper", body: <div><H>{roadmap.title}</H><ol className="mt-12 grid gap-10 lg:grid-cols-3">{roadmap.stages.map((s) => <li key={s.name} className="border-t-4 border-teal pt-5"><h2 className="text-3xl">{s.name}</h2><ul className="mt-4 grid gap-1.5 text-xl">{s.items.map((t) => <li key={t}>{t}</li>)}</ul></li>)}</ol></div> },
  { name: "Team and ask", bg: "bg-teal text-white", dark: true, body: <div className="grid gap-12 lg:grid-cols-2 lg:gap-20"><div><h1 className="text-4xl lg:text-5xl">{pitch.ask}</h1><ul className="mt-8 grid gap-4 text-xl lg:text-2xl">{pitch.asks.map((a) => <li key={a} className="border-t border-white/40 pt-4 leading-snug">{a}</li>)}</ul><Link href="/#contact" className="btn btn-light mt-9">Contact the team</Link></div><div><h2 className="text-4xl lg:text-5xl">{team.title}</h2><ul className="mt-8 grid gap-4">{team.members.map((m) => <li key={m.id} className="border-t border-white/40 pt-4"><strong className="text-xl lg:text-2xl">{m.name}</strong><br />{m.role}</li>)}</ul><p className="mt-6 border-t border-white/40 pt-4">{team.supervisor.label}: {team.supervisor.name}<br />{team.department}, UET Peshawar</p></div></div> },
];

export function PitchDeck() {
  const [i, setI] = useState(0), stage = useRef<HTMLDivElement>(null), touch = useRef<[number, number] | null>(null);
  const go = useCallback((n: number) => { const k = Math.max(0, Math.min(slides.length - 1, n)); setI(k); history.replaceState(null, "", `#${k + 1}`); stage.current?.scrollTo(0, 0); }, []);
  useEffect(() => { const n = Number(location.hash.slice(1)); if (n > 1 && n <= slides.length) setI(n - 1); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); go(i + 1); } if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); go(i - 1); } if (e.key === "Home") go(0); if (e.key === "End") go(slides.length - 1);
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [i, go]);
  const s = slides[i], b = "min-h-11 min-w-11 rounded-lg border-2 border-current px-4 text-base font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-default";
  return (
    <main id="content" className={`flex h-svh flex-col overflow-hidden ${s.bg} ${s.dark ? "on-dark" : ""}`} onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }} onTouchEnd={(e) => { if (!touch.current) return; const x = e.changedTouches[0].clientX - touch.current[0], y = e.changedTouches[0].clientY - touch.current[1]; if (Math.abs(x) > 70 && Math.abs(x) > 2 * Math.abs(y)) go(i + (x < 0 ? 1 : -1)); }}>
      <div ref={stage} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}: ${s.name}`} className="relative flex-1 overflow-x-hidden overflow-y-auto">
        <div key={i} className="mx-auto flex min-h-full w-full max-w-[100rem] flex-col-reverse justify-end gap-8 px-5 py-8 lg:flex-col lg:justify-center lg:px-20 lg:py-10">{s.body}</div>
      </div>
      <nav aria-label="Slides" className={`relative z-10 flex items-center gap-3 border-t px-5 py-2.5 lg:px-8 ${s.dark ? "border-white/30" : "border-ink/20"}`}>
        <Link href="/" className="mr-auto flex min-h-11 items-center text-base font-semibold hover:underline">{site.name}</Link>
        <p aria-live="polite" className="hidden text-base sm:block">{s.name}</p>
        <p className="whitespace-nowrap px-1 text-base sm:px-2">{i + 1} / {slides.length}</p>
        <button type="button" className={b} onClick={() => go(i - 1)} disabled={i === 0}>Back</button>
        <button type="button" className={b} onClick={() => go(i + 1)} disabled={i === slides.length - 1}>Next</button>
      </nav>
    </main>
  );
}
