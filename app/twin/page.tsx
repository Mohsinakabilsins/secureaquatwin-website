import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/Chrome";
import { TwinFrame } from "@/components/TwinFrame";
import { site, twin } from "@/lib/content";

export const metadata: Metadata = { title: "Live digital twin", description: twin.text, alternates: { canonical: "/twin" } };

export default function TwinPage() {
  return (
    <>
      <header className="relative z-20 flex min-h-16 flex-wrap items-center gap-x-6 border-b border-ink/10 bg-paper px-5">
        <Link href="/" className="mr-auto flex min-h-12 items-center gap-2.5 text-lg font-bold tracking-tight"><Mark />{site.name}</Link>
        <Link href="/research" className="hidden min-h-11 items-center text-base hover:underline sm:flex">Research</Link>
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border-2 border-ink px-4 text-base font-semibold group-open:bg-ink group-open:text-white">How to use</summary>
          <div className="absolute right-3 top-[calc(100%+.5rem)] w-[min(25rem,calc(100vw-1.5rem))] rounded-lg bg-paper p-6 shadow-[0_24px_60px_-16px_rgb(20_40_45/.55)]">
            <h2 className="text-2xl">How to use the twin</h2>
            <ol className="mt-4 grid gap-3.5">{twin.steps.map((s, i) => <li key={s} className="grid grid-cols-[1.5rem_1fr] leading-snug"><span className="font-bold text-teal">{i + 1}</span><span><strong className="font-semibold">{s}</strong><br /><span className="text-base text-slate">{twin.stepHelp[i]}</span></span></li>)}</ol>
          </div>
        </details>
      </header>
      <main id="content" className="pb-6"><h1 className="sr-only">Live digital twin of the Hayatabad E-block water network</h1><TwinFrame full /></main>
    </>
  );
}
