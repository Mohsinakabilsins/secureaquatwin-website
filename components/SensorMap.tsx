import net from "@/lib/network.json";
import sensors from "@/lib/sensors.json";
const d = (net.pipes as [number, string][]).map((p) => p[1]).join("");
export function SensorMap() {
  return (
    <svg viewBox={`-40 -40 ${net.w + 80} ${net.h + 80}`} role="img" aria-label="Map of the E-block network with the 12 sensors" className="w-full">
      <path d={d} fill="none" stroke="#9fb2b8" strokeWidth="5" strokeLinecap="round" />
      {(sensors as [string, string, number, number][]).map(([id, , x, y]) => { const left = ["MP-12", "MP-01"].includes(id); return <g key={id}><circle cx={x} cy={y} r="17" fill="#0b5d63" stroke="#fff" strokeWidth="6" /><text x={left ? x - 28 : x + 28} y={y + 12} textAnchor={left ? "end" : "start"} fontSize="36" fontWeight="700" fill="#14181b" stroke="#fbfbf9" strokeWidth="9" paintOrder="stroke">{id}</text></g>; })}
    </svg>
  );
}
