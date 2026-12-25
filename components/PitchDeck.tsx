"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { audience, facts, hero, how, links, pitch, problem, results, roadmap, site, team } from "@/lib/content";
import { ResultsChart } from "./Results";
import { StoryStage } from "./story/StoryStage";
import { TwinFrame } from "./TwinFrame";

const H = ({ children, w = "max-w-[14ch]" }: { children: React.ReactNode; w?: string }) => <h1 className={`${w} text-[clamp(2.4rem,min(5.6vw,11svh),6rem)] leading-[.96] tracking-[-.04em]`}>{children}</h1>;
const lead = "mt-6 max-w-[29ch] text-xl leading-snug lg:text-[1.4rem] lg:leading-snug";

/** ch: chapter of the 3D stage shown behind the slide. Slides without one have their own background. */
const slides: { name: string; ch?: number; bg?: string; dark?: boolean; body: React.ReactNode }[] = [
  { name: "Problem", ch: 1, body: <><H w="max-w-[11ch]">{problem.title}</H><p className={lead}>{problem.text}</p></> },
  { name: "Solution", ch: 0, body: <><H>{hero.title}</H><p className={lead}>{hero.text}</p><dl className="mt-8 flex gap-10">{facts.slice(0, 3).map((f) => <div key={f.label} className="flex flex-col-reverse"><dt className="text-base">{f.label}</dt><dd className="whitespace-nowrap text-3xl font-bold tracking-tight">{f.value}</dd></div>)}</dl></> },
  { name: "Live demo", bg: "bg-teal text-white", dark: true, body: <><h1 className="mb-5 text-3xl sm:text-4xl">Live demo</h1><TwinFrame /></> },
  { name: "How it works", ch: 6, dark: true, body: <><H w="max-w-[9ch]">{how.title}</H><ol className="mt-8 grid gap-3">{how.steps.map((s, i) => <li key={s.title} className="grid grid-cols-[2rem_1fr] text-xl font-semibold lg:text-2xl"><span className="text-[#7fd6d2]">{i + 1}</span>{s.title}</li>)}</ol></> },
  { name: "Results", bg: "bg-mist", body: <><h1 className="mb-7 max-w-[24ch] text-3xl sm:text-4xl lg:text-5xl">{results.title}</h1><ResultsChart /></> },
  { name: "Who it is for", bg: "bg-paper", body: <><H>{audience.title}</H><ul className="mt-10 grid gap-8 lg:grid-cols-3">{audience.list.map((a) => <li key={a.name}><div className="relative hidden aspect-[16/8] overflow-hidden rounded-xl bg-mist lg:block"><Image src={a.image} alt="" fill sizes="900px" className="scale-[1.9] object-cover" style={{ objectPosition: a.focus, transformOrigin: a.focus }} /></div><h2 className="mt-5 text-3xl">{a.name}</h2><p className="mt-3 max-w-[36ch] text-lg leading-snug">{a.text}</p></li>)}</ul></> },
  { name: "Roadmap", ch: 5, dark: true, body: <><H>{roadmap.title}</H><ol className="mt-9 grid max-w-xl gap-6">{roadmap.stages.map((s) => <li key={s.name} className="border-t-2 border-[#7fd6d2] pt-3"><h2 className="text-2xl lg:text-3xl">{s.name}</h2><p className="mt-1.5 text-lg leading-snug">{s.items.join(", ")}</p></li>)}</ol></> },
  { name: "Team and ask", bg: "bg-night text-white", dark: true, body: <div className="grid gap-12 lg:grid-cols-2 lg:gap-20"><div><H>{pitch.ask}</H><ul className="mt-8 grid gap-4 text-xl lg:text-2xl">{pitch.asks.map((a) => <li key={a} className="border-t border-white/40 pt-4 leading-snug">{a}</li>)}</ul></div><div><h2 className="text-3xl lg:text-4xl">{team.title}</h2><ul className="mt-6 grid gap-4">{team.members.map((m) => <li key={m.id} className="border-t border-white/40 pt-3"><strong className="text-xl lg:text-2xl">{m.name}</strong><br />{m.role}</li>)}</ul><p className="mt-5 border-t border-white/40 pt-4">{team.supervisor.label}: {team.supervisor.name}<br />{team.department}, UET Peshawar</p>{links.contactEmail && <p className="mt-5"><a className="link text-xl font-semibold" href={`mailto:${links.contactEmail}`}>{links.contactEmail}</a></p>}</div></div> },
];

export function PitchDeck() {
  const [i, setI] = useState(0), stage = useRef<HTMLDivElement>(null), touch = useRef<[number, number] | null>(null), [three, setThree] = useState<boolean | null>(null), seen = useRef(1);
  const go = useCallback((n: number) => { const k = Math.max(0, Math.min(slides.length - 1, n)); setI(k); history.replaceState(null, "", `#${k + 1}`); stage.current?.scrollTo(0, 0); }, []);
  useEffect(() => { const n = Number(location.hash.slice(1)); if (n > 1 && n <= slides.length) setI(n - 1); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); go(i + 1); } if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); go(i - 1); } if (e.key === "Home") go(0); if (e.key === "End") go(slides.length - 1);
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [i, go]);
  const s = slides[i], has = s.ch !== undefined; if (has) seen.current = s.ch!;
  const b = "min-h-11 min-w-11 rounded-lg border-2 border-current px-4 text-base font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-default", back = has ? (s.dark ? "text-white" : "") : s.bg;
  return (
    <main id="content" className={`relative h-svh overflow-hidden ${has ? (s.dark ? "bg-night" : "bg-mist") : ""}`} onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }} onTouchEnd={(e) => { if (!touch.current) return; const x = e.changedTouches[0].clientX - touch.current[0], y = e.changedTouches[0].clientY - touch.current[1]; if (Math.abs(x) > 70 && Math.abs(x) > 2 * Math.abs(y)) go(i + (x < 0 ? 1 : -1)); }}>
      <div className={has ? "" : "invisible"}><StoryStage chapter={seen.current} onReady={setThree} /></div>
      {has && three === false && !s.dark && <div className="absolute -bottom-[4%] -right-[7%] hidden aspect-[1582/932] w-[min(62vw,112svh)] lg:block"><Image src={s.ch === 1 ? "/images/board-contaminated.webp" : "/images/board-clear.webp"} alt="" fill sizes="70vw" /></div>}
      <div className={`relative z-10 flex h-full flex-col ${has && s.dark ? "bg-[linear-gradient(90deg,rgb(6_38_42/.85)_10%,transparent_62%)] max-lg:bg-night/70" : ""} ${back} ${s.dark ? "on-dark" : ""}`}>
        <div ref={stage} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}: ${s.name}`} className="flex-1 overflow-x-hidden overflow-y-auto">
          <div key={i} className="slide mx-auto flex min-h-full w-full max-w-[100rem] flex-col px-5 py-8 lg:justify-center lg:px-20 lg:py-10">{s.body}</div>
        </div>
        <nav aria-label="Slides" className={`flex items-center gap-3 px-5 py-3 lg:px-8 ${has ? (s.dark ? "bg-night/75" : "bg-mist/85") : ""}`}>
          <Link href="/" className="mr-auto flex min-h-11 items-center text-base font-semibold hover:underline">{site.name}</Link>
          <p aria-live="polite" className="hidden text-base sm:block">{s.name}</p>
          <p className="whitespace-nowrap px-1 text-base sm:px-2">{i + 1} / {slides.length}</p>
          <button type="button" className={b} onClick={() => go(i - 1)} disabled={i === 0}>Back</button>
          <button type="button" className={b} onClick={() => go(i + 1)} disabled={i === slides.length - 1}>Next</button>
        </nav>
        <div aria-hidden="true" className="h-1 bg-current/20"><div className="h-full bg-current transition-[width] duration-300" style={{ width: `${((i + 1) / slides.length) * 100}%` }} /></div>
      </div>
    </main>
  );
}
