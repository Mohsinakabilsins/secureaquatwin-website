import { results } from "@/lib/content";

const max5 = 30, maxD = 240;
export function ResultsChart({ dark = false }: { dark?: boolean }) {
  return (
    <figure>
      <table className="block w-full text-left lg:table lg:border-collapse">
        <thead className="sr-only lg:not-sr-only lg:table-header-group">
          <tr className="align-bottom text-base"><th scope="col" className="w-[30%] pb-4 font-normal"><span className="sr-only">Test condition</span></th><th scope="col" className="w-[38%] pb-4 pr-10 font-semibold">{results.colA}</th><th scope="col" className="pb-4 font-semibold">{results.colB}</th></tr>
        </thead>
        <tbody className="block lg:table-row-group">
          {results.rows.map((r) => {
            const bar = r.kind === "rule" ? "bg-[#7f949c]" : dark ? "bg-white" : "bg-teal", rule = dark ? "border-white/25" : "border-rule";
            return (
              <tr key={r.name} className={`block border-t py-4 lg:table-row lg:py-0 ${rule}`}>
                <th scope="row" className="block pb-2 font-semibold leading-snug lg:table-cell lg:py-5 lg:pr-8">{r.name}</th>
                <td className="block py-1 lg:table-cell lg:py-5 lg:pr-10"><span className="text-base lg:hidden">{results.colA}</span><span className="flex items-center gap-3"><span aria-hidden="true" className="h-7 flex-1"><span className={`block h-full rounded-r ${bar}`} style={{ width: `${(r.top5 / max5) * 100}%` }} /></span><span className="w-20 text-right text-2xl font-bold">{r.top5}%</span></span></td>
                <td className="block py-1 lg:table-cell lg:py-5"><span className="text-base lg:hidden">{results.colB}</span><span className="flex items-center gap-3"><span aria-hidden="true" className="relative h-7 flex-1"><span className={`absolute left-0 top-1/2 h-0.5 -translate-y-1/2 ${bar}`} style={{ width: `${(r.distance / maxD) * 100}%` }} /><span className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ${bar}`} style={{ left: `${(r.distance / maxD) * 100}%` }} /></span><span className="w-20 text-right text-xl font-semibold">{r.distance} m</span></span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption className={`mt-5 max-w-[70ch] border-t pt-4 text-base ${dark ? "border-white/25" : "border-rule text-slate"}`}>{results.note}</figcaption>
    </figure>
  );
}
