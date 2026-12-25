"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { cta, hero, problem } from "@/lib/content";

/** Hero and problem share one stage: the same model of the network, clean at first, contaminated as you scroll. */
export function Opening() {
  const ref = useRef<HTMLDivElement>(null), { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const spill = useTransform(p, [0.3, 0.72], [0, 1]), words = useTransform(p, [0.45, 0.75], [0, 1]);
  return (
    <div ref={ref} className="relative bg-mist">
      <div className="pointer-events-none absolute inset-0">
        <div className="sticky top-[var(--head)] flex h-[calc(100svh-var(--head))] items-end justify-end overflow-hidden">
          <div className="relative -mb-[4%] aspect-[1582/932] w-[128%] max-w-none shrink-0 translate-x-[12%] sm:w-[105%] lg:w-[min(66vw,118svh)] lg:translate-x-[7%]">
            <Image src="/images/board-clear.webp" alt="3D model of the Hayatabad E-block: houses, streets and the water pipes between them" fill priority sizes="(min-width: 1024px) 74vw, 128vw" />
            <motion.div style={{ opacity: spill }} className="absolute inset-0"><Image src="/images/board-contaminated.webp" alt="" fill sizes="(min-width: 1024px) 74vw, 128vw" /></motion.div>
          </div>
        </div>
      </div>
      <section aria-labelledby="hero-title" className="relative min-h-[calc(100svh-var(--head))]">
        <div className="wrap pt-10 lg:pt-[9svh]">
          <h1 id="hero-title" className="display max-w-[9.5ch]">{hero.title}</h1>
          <p className="mt-6 max-w-[34ch] text-lg leading-snug lg:max-w-[33ch] sm:text-xl">{hero.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/twin" className="btn btn-main">{cta.twin}</Link>
            <a href="#contact" className="btn btn-line bg-mist">{cta.contact}</a>
          </div>
        </div>
        <span data-pipe="left" className="absolute bottom-0 left-0 h-[18svh] w-px" />
      </section>
      <section aria-labelledby="problem-title" data-pipe="left" data-spill="" className="relative min-h-[calc(100svh-var(--head))]">
        <motion.div style={{ opacity: words }} className="wrap pt-12 lg:pt-[12svh]">
          <h2 id="problem-title" className="title max-w-[13ch]">{problem.title}</h2>
          <p className="mt-6 max-w-[36ch] text-lg leading-snug lg:max-w-[31ch]">{problem.text}</p>
          <p className="mt-5 max-w-[30ch] text-base font-semibold text-alarm"><span className="box-decoration-clone rounded bg-mist py-0.5 pr-2">{problem.caption}</span></p>
        </motion.div>
      </section>
    </div>
  );
}
