import Image from "next/image";
import Link from "next/link";
import { Footer, Header } from "@/components/Chrome";
import { ContactForm } from "@/components/ContactForm";
import { Features } from "@/components/Features";
import { HomeStage } from "@/components/HomeStage";
import { HowItWorks } from "@/components/HowItWorks";
import { Opening } from "@/components/Opening";
import { PipeLine } from "@/components/PipeLine";
import { ResultsExplorer } from "@/components/ResultsExplorer";
import { TeamList } from "@/components/Team";
import { TwinFrame } from "@/components/TwinFrame";
import { audience, contact, facts, features, links, results, roadmap, team, twin } from "@/lib/content";

export default function Home() {
  return (
    <>
      <Header />
      <HomeStage />
      <main id="content" className="relative z-10">
        <PipeLine />
        <Opening />

        <section id="twin" data-pipe="right" aria-labelledby="twin-title" className="on-dark band relative bg-teal text-white">
          <div className="wrap">
            <div className="mb-10 grid items-end gap-x-16 gap-y-5 lg:grid-cols-[1.5fr_1fr]">
              <h2 id="twin-title" className="title max-w-[13ch]">{twin.title}</h2>
              <p className="max-w-[44ch] text-xl leading-snug">{twin.text}</p>
            </div>
            <TwinFrame />
            <ol className="mt-10 grid gap-x-6 gap-y-6 sm:grid-cols-2 twin:grid-cols-5">
              {twin.steps.map((s, i) => <li key={s} className="border-t-2 border-white/45 pt-4"><span className="text-3xl font-bold">{i + 1}</span><strong className="mt-1 block text-lg font-semibold leading-snug">{s}</strong><span className="mt-1 block text-base leading-snug text-white/85">{twin.stepHelp[i]}</span></li>)}
            </ol>
          </div>
        </section>

        <HowItWorks />

        <section data-pipe="right" aria-labelledby="facts-title" className="relative bg-paper pt-28 lg:pt-44">
          <div className="wrap">
            <h2 id="facts-title" className="title max-w-[14ch]">One real neighbourhood, modelled in full</h2>
            <dl className="mt-12 grid grid-cols-2 border-b border-rule md:grid-cols-3">
              {facts.map((f) => <div key={f.label} className="flex flex-col-reverse justify-end border-t border-rule py-6"><dt className="text-lg">{f.label}</dt><dd className="text-[clamp(2.75rem,6.6vw,6rem)] font-bold leading-none tracking-[-.045em] text-teal">{f.value}</dd></div>)}
            </dl>
          </div>
        </section>

        <section data-pipe="left" aria-labelledby="features-title" className="band relative bg-paper">
          <div className="wrap"><h2 id="features-title" className="title mb-12 max-w-[13ch]">{features.title}</h2><Features /></div>
        </section>

        <section data-pipe="right" aria-labelledby="results-title" className="band relative bg-mist">
          <div className="wrap">
            <h2 id="results-title" className="title max-w-[15ch]">{results.title}</h2>
            <p className="mb-14 mt-6 max-w-[58ch] text-xl leading-snug">{results.text}</p>
            <ResultsExplorer />
            <div className="mt-10 flex flex-wrap gap-3"><Link href="/research" className="btn btn-main">Read the method</Link><a href={links.resultsCsv} download className="btn btn-line">Download the results (CSV)</a></div>
          </div>
        </section>

        <section data-pipe="left" aria-labelledby="who-title" className="band relative bg-paper">
          <div className="wrap">
            <h2 id="who-title" className="title mb-12">{audience.title}</h2>
            <ul className="grid gap-x-8 gap-y-14 lg:grid-cols-3">
              {audience.list.map((a) => <li key={a.name}><div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-mist"><Image src={a.image} alt="" fill sizes="(min-width: 1024px) 900px, 200vw" className="origin-center scale-[1.9] object-cover" style={{ objectPosition: a.focus, transformOrigin: a.focus }} /></div><h3 className="mt-6 text-3xl">{a.name}</h3><p className="mt-3 max-w-[38ch] leading-snug">{a.text}</p></li>)}
            </ul>
          </div>
        </section>

        <section data-pipe="right" aria-labelledby="road-title" className="band relative bg-paper">
          <div className="wrap">
            <h2 id="road-title" className="title mb-14">{roadmap.title}</h2>
            <ol className="grid gap-y-12 lg:grid-cols-[1.5fr_1fr_1fr]">
              {roadmap.stages.map((s, i) => (
                <li key={s.name}>
                  <div aria-hidden="true" className="relative h-6"><span className={`absolute inset-x-0 top-1.5 h-3 ${i === 2 ? "border-y-2 border-dashed border-[#7f949c]" : "border-y-2 border-[#7f949c] bg-fog"}`} />{i < 2 && <span className={`absolute left-0 top-2 h-2 bg-teal ${i ? "w-1/4" : "w-full"}`} />}<span className={`absolute left-0 top-0 h-6 w-3 rounded-sm ${i === 2 ? "bg-[#7f949c]" : "bg-teal"}`} /></div>
                  <h3 className="mt-5 text-3xl lg:text-4xl">{s.name}</h3>
                  <ul className="mt-4 grid gap-1.5 text-lg">{s.items.map((t) => <li key={t}>{t}</li>)}</ul>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section data-pipe="left" aria-labelledby="team-title" className="band relative bg-fog">
          <div className="wrap">
            <h2 id="team-title" className="title mb-10">{team.title}</h2>
            <TeamList />
            <p className="mt-8 text-xl leading-snug"><strong className="font-semibold">{team.supervisor.label}: {team.supervisor.name}</strong><br />{team.department}, {team.university}</p>
          </div>
        </section>

        <section id="contact" data-pipe="right" aria-labelledby="contact-title" className="on-dark band relative bg-night text-white">
          <div className="wrap grid gap-12 lg:grid-cols-2 lg:gap-20">
            <div>
              <h2 id="contact-title" className="display">{contact.title}</h2>
              <p className="mt-7 max-w-[36ch] text-xl leading-snug">{contact.text}</p>
              {links.contactEmail && <p className="mt-8"><a href={`mailto:${links.contactEmail}`} className="link inline-flex min-h-11 items-center text-2xl font-semibold">{links.contactEmail}</a></p>}
            </div>
            <div className="rounded-xl bg-paper p-6 text-ink sm:p-9 lg:mr-6"><ContactForm /></div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
