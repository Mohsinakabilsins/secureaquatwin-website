import Image from "next/image";
import Link from "next/link";
import { cta, hero, problem } from "@/lib/content";

/** Hero and problem. Both are see-through: the 3D stage behind them shows the network, first clean, then contaminated. */
export function Opening() {
  return (
    <>
      <section data-ch="0" aria-labelledby="hero-title" className="relative flex min-h-svh flex-col">
        <div className="stage-poster pointer-events-none absolute inset-0 -z-10 flex items-end justify-end overflow-hidden bg-mist">
          <div className="relative -mb-[4%] aspect-[1582/932] w-[128%] shrink-0 translate-x-[12%] lg:w-[min(66vw,118svh)] lg:translate-x-[7%]"><Image src="/images/board-clear.webp" alt="3D model of the Hayatabad E-block: houses, streets and the water pipes between them" fill priority sizes="(min-width: 1024px) 66vw, 128vw" /></div>
        </div>
        <div className="wrap pt-24 lg:flex lg:min-h-svh lg:flex-col lg:justify-center lg:pb-8 lg:pt-20">
          <h1 id="hero-title" className="display max-w-[10.5ch]">{hero.title}</h1>
          <p className="mt-6 max-w-[34ch] text-lg leading-snug lg:max-w-[33ch] lg:text-xl">{hero.text}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/twin" className="btn btn-main">{cta.twin}</Link>
            <a href="#contact" className="btn btn-line bg-mist">{cta.contact}</a>
          </div>
        </div>
        <span data-pipe="left" className="absolute bottom-0 left-0 h-[14svh] w-px" />
      </section>
      <section data-ch="1" data-pipe="left" data-spill="" aria-labelledby="problem-title" className="relative min-h-[150svh]">
        <div className="wrap sticky top-0 flex min-h-svh flex-col pt-20 lg:justify-center lg:pt-6">
          <h2 id="problem-title" className="title max-w-[11ch] lg:text-[clamp(2.5rem,min(4.6vw,10svh),5rem)]">{problem.title}</h2>
          <p className="mt-5 max-w-[36ch] text-lg leading-snug lg:max-w-[31ch]">{problem.text}</p>
          <p className="mt-5"><span className="rounded bg-alarm box-decoration-clone px-2.5 py-1 text-base font-semibold text-white">{problem.caption}</span></p>
        </div>
      </section>
    </>
  );
}
