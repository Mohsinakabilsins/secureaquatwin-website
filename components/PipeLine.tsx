"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion, useScroll, useSpring, useMotionValueEvent } from "framer-motion";

type Shape = { d: string; w: number; h: number; spill: [number, number]; joints: [number, number][]; side: number };

/** The pipe that runs down the home page. Sections mark their side with data-pipe="left|right"; the one with data-spill turns the water orange. */
export function PipeLine() {
  const box = useRef<SVGSVGElement>(null), water = useRef<SVGPathElement>(null), clip = useRef<SVGRectElement>(null);
  const [s, setS] = useState<Shape | null>(null);
  const table = useRef<{ len: number; at: number[] }>({ len: 0, at: [] });
  const still = useReducedMotion(), { scrollY } = useScroll(), level = useSpring(0, { stiffness: 90, damping: 26, restDelta: 0.5 });

  useEffect(() => {
    const host = box.current!.parentElement!;
    const measure = () => {
      const r = host.getBoundingClientRect(), w = r.width, h = r.height, wide = w >= 1024, wrap = Math.min(w, 1360), side = (w - wrap) / 2;
      const x = { left: wide ? side + 34 : 18, right: wide ? w - side - 34 : 18 };
      const parts = [...host.querySelectorAll<HTMLElement>("[data-pipe]")].map((e) => { const b = e.getBoundingClientRect(); return { top: b.top - r.top, bottom: b.bottom - r.top, x: x[(wide ? e.dataset.pipe : "left") as "left" | "right"], spill: "spill" in e.dataset }; });
      if (!parts.length) return;
      const R = 26, joints: [number, number][] = []; let cx = parts[0].x, d = `M${cx} ${parts[0].top}`;
      for (const p of parts.slice(1)) {
        const y = p.top + (wide ? 56 : 0);
        if (p.x !== cx) { const q = p.x > cx ? 1 : -1; d += `V${y - R}Q${cx} ${y} ${cx + q * R} ${y}H${p.x - q * R}Q${p.x} ${y} ${p.x} ${y + R}`; cx = p.x; }
        joints.push([cx, y + (wide ? 74 : 30)]);
      }
      const last = parts[parts.length - 1]; d += `V${last.bottom - 40}`;
      const sp = parts.find((p) => p.spill);
      setS({ d, w, h, joints, side: wide ? 1 : 0.75, spill: sp ? [sp.top, sp.bottom + (wide ? 40 : 0)] : [0, 0] });
    };
    measure(); const o = new ResizeObserver(measure); o.observe(host); return () => o.disconnect();
  }, []);

  const pour = (y: number) => {
    const { len, at } = table.current; if (!water.current || !len) return; let i = 0; while (i < at.length - 1 && at[i] < y) i++;
    const l = (i / (at.length - 1)) * len; water.current.style.strokeDasharray = `${l} ${len + 10}`; clip.current?.setAttribute("height", String(Math.max(0, at[i] - 6)));
  };
  useEffect(() => {
    if (!s || !water.current) return; const len = water.current.getTotalLength(), n = 500;
    table.current = { len, at: Array.from({ length: n + 1 }, (_, i) => water.current!.getPointAtLength((i / n) * len).y) };
    const go = () => { const r = box.current!.getBoundingClientRect(), y = innerHeight * 0.62 - r.top; if (still) { level.jump(s.h); pour(s.h); } else level.set(innerHeight + scrollY.get() >= document.documentElement.scrollHeight - 8 ? s.h : y); };
    go(); pour(level.get()); const off = scrollY.on("change", go); addEventListener("resize", go); return () => { off(); removeEventListener("resize", go); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, still]);
  useMotionValueEvent(level, "change", pour);

  const T = "#0b5d63", O = "#ff6a1a", k = s?.side ?? 1, st = (y: number) => (s ? y / s.h : 0);
  return (
    <svg ref={box} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-hidden" viewBox={s ? `0 0 ${s.w} ${s.h}` : undefined} preserveAspectRatio="none">
      {s && (
        <>
          <defs>
            <linearGradient id="pipe-water" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={s.h}>
              <stop offset={st(s.spill[0] + 60)} stopColor={T} /><stop offset={st(s.spill[0] + 160)} stopColor={O} /><stop offset={st(s.spill[1] - 60)} stopColor={O} /><stop offset={st(s.spill[1])} stopColor={T} />
            </linearGradient>
            <clipPath id="pipe-wet"><rect ref={clip} x="0" y="0" width={s.w} height="0" /></clipPath>
          </defs>
          <path d={s.d} fill="none" stroke="#7f949c" strokeWidth={15 * k} />
          <path d={s.d} fill="none" stroke="#eef3f4" strokeWidth={12 * k} />
          <path ref={water} d={s.d} fill="none" stroke="url(#pipe-water)" strokeWidth={8 * k} style={{ strokeDasharray: "0 99999" }} />
          {!still && <path d={s.d} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth={2 * k} className="flow" clipPath="url(#pipe-wet)" />}
          {s.joints.map(([x, y], i) => <rect key={i} x={x - 12 * k} y={y - 6 * k} width={24 * k} height={12 * k} rx={2.5} fill="#7f949c" />)}
        </>
      )}
    </svg>
  );
}
