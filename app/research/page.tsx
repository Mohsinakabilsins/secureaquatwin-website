import type { Metadata } from "next";
import Image from "next/image";
import { Footer, Header } from "@/components/Chrome";
import { ResultsChart } from "@/components/Results";
import { links, research, results } from "@/lib/content";

export const metadata: Metadata = { title: "Research", description: research.intro, alternates: { canonical: "/research" } };

export default function ResearchPage() {
  return (
    <>
      <Header />
      <main id="content" className="relative">
        <div className="wrap !pl-5 pb-24 pt-28 lg:!pl-20 lg:pt-40">
          <h1 className="display max-w-[10ch]">{research.title}</h1>
          <p className="mt-7 max-w-[48ch] text-xl leading-snug">{research.intro}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href={links.resultsCsv} download className="btn btn-main">{research.downloads.csv}</a>
            {links.paper ? <a href={links.paper} download className="btn btn-line">{research.downloads.paper}</a> : <button type="button" disabled className="btn border-rule text-slate !cursor-default">{research.downloads.paperMissing}</button>}
          </div>
          <Image src="/images/screen-spread.webp" alt="The digital twin one hour after the first alarm: contaminated blocks in red, monitoring points and the ranked list of likely sources" width={1700} height={1020} priority sizes="(min-width: 1360px) 1200px, 95vw" className="mt-14 w-full rounded-xl shadow-[0_40px_80px_-30px_rgb(6_38_42/.5)]" />
          <section aria-labelledby="m" className="mt-20 lg:mt-28">
            <h2 id="m" className="text-3xl sm:text-4xl">How it works</h2>
            <dl className="mt-8 border-b border-rule">{research.method.map((x) => <div key={x.name} className="grid gap-x-10 gap-y-2 border-t border-rule py-6 lg:grid-cols-[17rem_1fr]"><dt className="text-xl font-semibold">{x.name}</dt><dd className="max-w-[68ch]">{x.text}</dd></div>)}</dl>
          </section>
          <section aria-labelledby="r" className="mt-20 lg:mt-28">
            <h2 id="r" className="max-w-[20ch] text-3xl sm:text-4xl">{results.title}</h2>
            <p className="mb-12 mt-6 max-w-[68ch]">{research.test}</p>
            <ResultsChart />
          </section>
          <section aria-labelledby="l" className="mt-20 lg:mt-28">
            <h2 id="l" className="text-3xl sm:text-4xl">{research.limitsTitle}</h2>
            <ul className="mt-7 grid max-w-[68ch] list-disc gap-3 pl-6 marker:text-teal">{research.limits.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
