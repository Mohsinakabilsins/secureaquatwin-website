import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Header } from "@/components/Chrome";
import { SensorMap } from "@/components/SensorMap";
import { cta, data, links } from "@/lib/content";
import sensors from "@/lib/sensors.json";

export const metadata: Metadata = { title: "Data and model", description: data.intro, alternates: { canonical: "/data" } };
const Code = ({ children, label }: { children: string; label: string }) => <pre tabIndex={0} aria-label={label} className="overflow-x-auto rounded-xl bg-night p-5 font-mono text-[.95rem] leading-relaxed text-[#dff6f4]">{children}</pre>;

export default function DataPage() {
  const actions = [
    <><a key="a" href={links.datasetExample} download className="btn btn-main">Download an example CSV</a><Link key="b" href="/twin" className="btn btn-line">{cta.twin}</Link></>,
    <><a key="a" href={links.colab} target="_blank" rel="noreferrer" className="btn btn-main">Open the notebook in Colab</a><a key="b" href={links.trainingFolder} target="_blank" rel="noreferrer" className="btn btn-line">See the training kit</a></>,
    <Link key="a" href="/twin" className="btn btn-main">{cta.twin}</Link>,
  ];
  return (
    <>
      <Header />
      <main id="content">
        <div className="bg-mist"><div className="wrap !pl-5 pb-16 pt-28 lg:!pl-20 lg:pb-24 lg:pt-36"><h1 className="display max-w-[13ch]">{data.title}</h1><p className="mt-7 max-w-[44ch] text-xl leading-snug">{data.intro}</p></div></div>
        <div className="wrap !pl-5 lg:!pl-20">
          <ol>
            {data.steps.map((s, i) => (
              <li key={s.name} className="grid gap-x-16 gap-y-8 border-b border-rule py-16 lg:grid-cols-[1fr_1.1fr] lg:py-24">
                <div>
                  <h2 className="flex gap-5 text-3xl sm:text-5xl"><span className="text-teal">{i + 1}</span>{s.title}</h2>
                  <p className="mt-5 max-w-[52ch] leading-relaxed">{s.text}</p>
                  <div className="mt-7 flex flex-wrap gap-3">{actions[i]}</div>
                </div>
                {i === 0 && <div className="min-w-0"><Code label="Example of the dataset format">{data.sample}</Code><dl className="mt-6">{data.columns.map((c) => <div key={c.name} className="grid gap-x-5 border-t border-rule py-3 sm:grid-cols-[8.5rem_9rem_1fr]"><dt className="font-mono text-base font-semibold">{c.name}</dt><dd className="text-base text-slate">{c.need}</dd><dd className="text-base">{c.text}</dd></div>)}</dl></div>}
                {i === 1 && <div className="self-center rounded-xl bg-fog p-7 lg:p-9"><h3 className="text-2xl">{data.why}</h3>{data.whyText.map((t) => <p key={t} className="mt-4 leading-relaxed">{t}</p>)}</div>}
                {i === 2 && <div className="min-w-0 self-center"><h3 className="text-2xl">{data.live}</h3><p className="mb-5 mt-3 leading-relaxed">{data.liveText}</p><Code label="Code to send a live reading">{data.liveCode}</Code></div>}
              </li>
            ))}
          </ol>
          <section aria-labelledby="where" className="grid gap-x-16 gap-y-10 py-16 lg:grid-cols-[1.2fr_1fr] lg:py-24">
            <SensorMap />
            <div className="self-center"><h2 id="where" className="text-3xl sm:text-5xl">{data.sensorsTitle}</h2><p className="mt-5 max-w-[44ch] leading-relaxed">{data.sensorsText}</p><ul className="mt-7 grid grid-cols-2 gap-x-8 sm:grid-cols-3">{sensors.map(([id, node]) => <li key={id} className="flex justify-between border-t border-rule py-2.5"><strong className="font-semibold">{id}</strong><span className="text-slate">{node}</span></li>)}</ul></div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
