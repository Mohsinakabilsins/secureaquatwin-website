"use client";
import { useState } from "react";
import net from "@/lib/network.json";
import { results } from "@/lib/content";

const streets = (net.pipes as [number, string][]).map((p) => p[1]).join(""), at = { x: 560, y: 480 };

/** Pick a condition: the dots show how often the source is in the top 5, the ring shows the typical distance at true scale. */
export function ResultsExplorer() {
  const [i, setI] = useState(0), r = results.rows[i], rule = r.kind === "rule", n = Math.round(r.top5), dot = rule ? "bg-[#55686f]" : "bg-teal";
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
      <fieldset>
        <legend className="mb-4 font-semibold">{results.pick}</legend>
        <div className="border-b border-ink/20">
          {results.rows.map((q, k) => (
            <label key={q.name} className={`grid cursor-pointer grid-cols-[1.5rem_1fr_auto] items-center gap-x-3 border-t border-ink/20 py-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${k === i ? "text-ink" : "text-slate hover:text-ink"}`}>
              <input type="radio" name="condition" checked={k === i} onChange={() => setI(k)} className="size-5 accent-teal outline-none" />
              <span className="text-lg font-semibold leading-snug">{q.name}</span>
              <span className="text-right text-lg font-semibold">{q.top5}%<span className="block text-base font-normal">{q.distance} m</span></span>
              <span aria-hidden="true" className="col-span-3 mt-3 h-2.5 rounded-full bg-ink/10"><span className={`block h-full rounded-full ${q.kind === "rule" ? "bg-[#55686f]" : "bg-teal"} ${k === i ? "" : "opacity-45"}`} style={{ width: `${q.top5 * 3}%` }} /></span>
            </label>
          ))}
        </div>
        <p className="mt-4 text-base text-slate">{results.colA}, and the median distance from the first candidate to the true source.</p>
      </fieldset>
      <div aria-live="polite" className="grid content-start gap-10 sm:grid-cols-2">
        <figure className="flex flex-col">
          <div aria-hidden="true" className="grid aspect-square grid-cols-10 gap-[3.5%]">{Array.from({ length: 100 }, (_, k) => <span key={k} className={`rounded-full transition-all duration-300 ${k < n ? dot : "scale-75 bg-ink/15"}`} style={{ transitionDelay: `${(k % 10) * 12 + Math.floor(k / 10) * 24}ms` }} />)}</div>
          <figcaption className="mt-5 leading-snug"><strong className="block text-5xl font-bold tracking-tight">{r.top5}%</strong>{n} {results.dots}.</figcaption>
        </figure>
        <figure className="flex flex-col">
          <svg viewBox="200 120 720 720" aria-hidden="true" className="aspect-square w-full rounded-lg bg-white">
            <path d={streets} fill="none" stroke="#9fb2b8" strokeWidth="4" strokeLinecap="round" />
            <circle cx={at.x} cy={at.y} r={r.distance} fill={rule ? "#55686f" : "#0b5d63"} fillOpacity=".16" stroke={rule ? "#55686f" : "#0b5d63"} strokeWidth="5" style={{ transition: "r .5s cubic-bezier(.3,0,.1,1)" }} />
            <circle cx={at.x} cy={at.y} r="13" fill="#c42d14" stroke="#fff" strokeWidth="4" />
          </svg>
          <figcaption className="mt-5 leading-snug"><strong className="block text-5xl font-bold tracking-tight">{r.distance} m</strong>{results.ring}.</figcaption>
        </figure>
        <p className="border-t border-ink/20 pt-4 text-base sm:col-span-2">{results.note}</p>
      </div>
    </div>
  );
}
