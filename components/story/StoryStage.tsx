"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { StoryScene } from "./scene";

/** Fixed 3D stage behind the page. Elements with data-ch="n" set the chapter as they pass the middle of the screen; `chapter` sets it directly (pitch). */
export function StoryStage({ chapter, onReady }: { chapter?: number; onReady?: (ok: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), labels = useRef<HTMLDivElement>(null), story = useRef<StoryScene | null>(null), [ready, setReady] = useState(false), still = !!useReducedMotion(), want = useRef(chapter); want.current = chapter;
  useEffect(() => {
    let off = false; const clean: (() => void)[] = [], on = (t: EventTarget, n: string, f: EventListener) => { t.addEventListener(n, f, { passive: true }); clean.push(() => t.removeEventListener(n, f)); };
    const start = async () => {
      try {
        const { createStory } = await import("./scene"); if (off) return; const s = await createStory(canvas.current!, labels.current!, still); if (off) { s.dispose(); return; } story.current = s;
        const place = (jump = false) => {
          if (want.current !== undefined) { s.to(want.current, jump); return true; }
          const m = innerHeight / 2, L = [...document.querySelectorAll<HTMLElement>("[data-ch]")].map((e) => { const r = e.getBoundingClientRect(); return { c: Number(e.dataset.ch), y: (r.top + r.bottom) / 2, seen: r.bottom > -40 && r.top < innerHeight + 40 }; }); if (!L.length) return false;
          let p = L[0].c; for (let i = 0; i < L.length; i++) { if (L[i].y <= m) p = L[i].c; const n = L[i + 1]; if (n && L[i].y <= m && n.y > m && n.c === L[i].c + 1 && !(L[i].c === 1)) p = L[i].c + (m - L[i].y) / (n.y - L[i].y); if (n && L[i].c === 1 && L[i].y <= m && n.y > m) p = n.seen && !L[i].seen ? 2 : 1; }
          s.to(p, jump); return L.some((q) => q.seen);
        };
        let live: boolean | null = null; const tick = () => { const v = place() && !document.hidden; if (v !== live) { live = v; s.run(v); } };
        place(true); tick(); on(window, "scroll", tick); on(document, "visibilitychange", tick); on(window, "pointermove", ((e: PointerEvent) => { if (e.pointerType === "mouse") s.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }) as EventListener);
        const o = new ResizeObserver(() => { s.resize(); tick(); }); o.observe(canvas.current!); clean.push(() => o.disconnect()); setReady(true); onReady?.(true);
      } catch (e) { console.warn("The 3D story could not start; showing pictures instead.", e); onReady?.(false); }
    };
    const id = window.setTimeout(start, 60); clean.push(() => clearTimeout(id)); return () => { off = true; clean.forEach((f) => f()); story.current?.dispose(); story.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);
  useEffect(() => { if (chapter !== undefined) story.current?.to(chapter); }, [chapter]);
  return (
    <div aria-hidden="true" className={`pointer-events-none fixed inset-0 z-0 overflow-hidden transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
      <canvas ref={canvas} className="block h-full w-full" /><div ref={labels} className="absolute inset-0" />
    </div>
  );
}
