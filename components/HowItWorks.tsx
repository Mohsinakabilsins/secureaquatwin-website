import { how } from "@/lib/content";
import { NetworkMap } from "./NetworkMap";

/** Night view. Each step is a chapter of the 3D stage behind it; without 3D, a drawing of the network takes its place. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" data-pipe="left" className="how on-dark relative text-white">
      <div className="how-map pointer-events-none absolute inset-0 -z-10 bg-night"><div className="sticky top-0 ml-auto h-svh w-full p-6 opacity-60 lg:w-3/5"><NetworkMap step={2} /></div></div>
      <div data-ch="2" className="wrap flex min-h-[120svh] flex-col justify-end pb-[18svh] pt-24 lg:justify-center lg:pb-0">
        <h2 id="how-title" className="title max-w-[9ch]">{how.title}</h2>
        <p className="mt-5 max-w-[36ch] text-xl leading-snug">{how.intro}</p>
      </div>
      <ol>
        {how.steps.map((s, i) => (
          <li key={s.title} data-ch={i === 0 ? 2 : i + 2} className="wrap flex min-h-[125svh] items-end pb-[17svh] lg:items-center lg:pb-0">
            <div className="max-w-[27rem] rounded-xl bg-night/85 p-5 lg:bg-night/70 lg:p-7">
              <h3 className="flex gap-4 text-3xl lg:text-4xl"><span className="text-[#7fd6d2]">{i + 1}</span>{s.title}</h3>
              <p className="mt-3 text-lg leading-snug lg:mt-4">{s.text}</p>
              {i === 4 && <p className="mt-4 border-t border-white/30 pt-4 text-base leading-snug text-white/85">{how.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
