"use client";
import { useEffect, useRef, useState } from "react";
import { how } from "@/lib/content";
import { NetworkMap } from "./NetworkMap";

export function HowItWorks() {
  const [step, setStep] = useState(0), list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step)); }), { rootMargin: innerWidth < 1024 ? "-68% 0px -27% 0px" : "-48% 0px -48% 0px" });
    list.current!.querySelectorAll("li").forEach((l) => o.observe(l)); return () => o.disconnect();
  }, []);
  return (
    <div className="grid lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <div className="sticky top-[var(--head)] z-10 h-[42svh] self-start bg-paper py-3 lg:top-24 lg:h-[calc(100svh-9rem)] lg:py-0"><NetworkMap step={step} /></div>
      <ol ref={list} className="lg:py-[18svh]">
        {how.steps.map((s, i) => (
          <li key={s.title} data-step={i} className="flex min-h-[46svh] flex-col justify-center py-8 lg:min-h-[62svh]">
            <h3 className="flex gap-4 text-2xl sm:text-3xl"><span className="text-teal">{i + 1}</span>{s.title}</h3>
            <p className="mt-3 max-w-[44ch]">{s.text}</p>
            {i === 4 && <p className="mt-5 max-w-[44ch] border-t border-rule pt-4 text-base text-slate">{how.note}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
