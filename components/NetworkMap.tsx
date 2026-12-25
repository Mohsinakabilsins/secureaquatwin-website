import net from "@/lib/network.json";

type Pipe = [number, string];
const W = { 3: 3, 4: 4.6, 6: 7, 8: 10 } as Record<number, number>, late = new Set(net.late), early = new Set(net.early);
const by = (f: (i: number) => boolean) => (net.pipes as Pipe[]).reduce<Record<number, string>>((m, [d, p], i) => { if (f(i)) m[d] = (m[d] ?? "") + p; return m; }, {});
const all = by(() => true), wetLate = by((i) => late.has(i)), wetEarly = by((i) => early.has(i));
const layer = (on: boolean) => ({ opacity: on ? 1 : 0, transition: "opacity .6s" });
const rows = [...net.top].map((t, i) => ({ id: t[0] as string, x: t[1] as number, y: t[2] as number, n: i + 1 })).sort((a, b) => a.y - b.y).map((t, i) => ({ ...t, ly: 14 + i * 34 }));

/** The real E-block network, drawn from the EPANET model. `step` 0 to 4 follows the five steps on the home page. */
export function NetworkMap({ step }: { step: number }) {
  const zoom = step === 4, alt = ["Map of all 508 pipes", "Pipes drawn by size, with the tube wells and the tank", "Contaminated pipes in orange", "Monitoring points; four have raised an alarm", "The five most likely source junctions, close to the true source"][step];
  return (
    <svg viewBox={`-30 -20 ${net.w + 60} ${net.h + 40}`} role="img" aria-label={alt} className="h-full w-full overflow-hidden">
      <g style={{ transform: zoom ? "translate(-190px,120px) scale(2.15)" : "none", transition: "transform 1s cubic-bezier(.6,0,.2,1)" }}>
        {Object.entries(all).map(([d, p]) => <path key={d} d={p} fill="none" stroke={step === 0 ? "#44525a" : step === 1 ? "#0b5d63" : "#9db0b7"} strokeWidth={step === 0 ? 3 : W[+d]} style={{ transition: "stroke .6s, stroke-width .6s" }} strokeLinecap="round" />)}
        <g style={layer(step === 2)}>{Object.entries(wetLate).map(([d, p]) => <path key={d} d={p} fill="none" stroke="#ff6a1a" strokeWidth={W[+d] + 2.5} strokeLinecap="round" />)}</g>
        <g style={layer(step >= 3)}>{Object.entries(step === 3 ? wetEarly : wetLate).map(([d, p]) => <path key={d} d={p} fill="none" stroke="#ff6a1a" strokeOpacity={zoom ? 0.45 : 1} strokeWidth={W[+d] + 1} strokeLinecap="round" />)}</g>
        <g style={layer(step === 1)}>{net.wells.map(([id, , x, y]) => <g key={id as string}><circle cx={x as number} cy={y as number} r="17" fill="#fff" stroke="#0b5d63" strokeWidth="6" /></g>)}</g>
        <g style={layer(step === 3)}>{net.monitors.map(([id, x, y, a]) => <g key={id as string}><circle cx={x as number} cy={y as number} r="15" fill={a ? "#c42d14" : "#fff"} stroke={a ? "#c42d14" : "#0b5d63"} strokeWidth="6" />{id === net.first && <g><rect x={(x as number) - 14} y={(y as number) - 82} width="304" height="54" rx="8" fill="#c42d14" /><text x={(x as number) + 6} y={(y as number) - 44} fontSize="31" fontWeight="700" fill="#fff">{`${id}: first alarm`}</text></g>}</g>)}</g>
        <g style={layer(zoom)}>
          {rows.map((r) => <g key={r.id}><path d={`M${r.x} ${r.y}L${385} ${r.ly}`} stroke="#14181b" strokeWidth="1.4" fill="none" /><circle cx={r.x} cy={r.y} r="6" fill={r.id === net.source[0] ? "#c42d14" : "#ff6a1a"} stroke="#fff" strokeWidth="1.5" /><rect x="385" y={r.ly - 14} width={r.id === net.source[0] ? 170 : 78} height="28" rx="4" fill="#fff" stroke="#14181b" strokeWidth="1.4" /><text x="393" y={r.ly + 6} fontSize="17" fontWeight="700" fill="#14181b">{`${r.n}. ${r.id}`}{r.id === net.source[0] && <tspan fill="#c42d14">{"  true source"}</tspan>}</text></g>)}
        </g>
      </g>
    </svg>
  );
}
