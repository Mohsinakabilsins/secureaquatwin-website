import Image from "next/image";
import Link from "next/link";
import { Footer, Header } from "@/components/Chrome";
import { ContactForm } from "@/components/ContactForm";
import { HowItWorks } from "@/components/HowItWorks";
import { Opening } from "@/components/Opening";
import { PipeLine } from "@/components/PipeLine";
import { ResultsChart } from "@/components/Results";
import { TeamList } from "@/components/Team";
import { TwinFrame } from "@/components/TwinFrame";
import { audience, contact, cta, facts, features, how, results, roadmap, team, twin } from "@/lib/content";

export default function Home() {
  return (
    <>
      <Header />
      <main id="content" className="relative">
        <PipeLine />
        <Opening />

        <section id="twin" data-pipe="right" aria-labelledby="twin-title" className="on-dark band bg-teal text-white">
          <div className="wrap">
            <h2 id="twin-title" className="title max-w-[17ch]">{twin.title}</h2>
            <p className="mb-12 mt-6 max-w-[56ch] text-xl leading-snug">{twin.text}</p>
            <TwinFrame />
            <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-5 border-t border-white/30 pt-6">
              {facts.map((f) => <div key={f.label} className="flex flex-col-reverse"><dt className="text-base">{f.label}</dt><dd className="text-3xl font-bold tracking-tight">{f.value}</dd></div>)}
            </dl>
          </div>
        </section>

        <section data-pipe="left" aria-labelledby="how-title" className="pt-24 lg:pt-36">
          <div className="wrap"><h2 id="how-title" className="title mb-6 max-w-[15ch]">{how.title}</h2><HowItWorks /></div>
        </section>

        <section data-pipe="right" aria-labelledby="features-title" className="band">
          <div className="wrap grid gap-14 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
            <div>
              <h2 id="features-title" className="title max-w-[12ch]">{features.title}</h2>
              <dl className="mt-10 border-b border-rule">{features.list.map((f) => <div key={f.name} className="grid gap-x-8 gap-y-1 border-t border-rule py-5 sm:grid-cols-[13rem_1fr]"><dt className="text-xl font-semibold leading-snug">{f.name}</dt><dd>{f.text}</dd></div>)}</dl>
            </div>
            <figure className="self-end"><Image src="/images/ranking-panel.webp" alt={features.imageAlt} width={648} height={1640} sizes="(min-width: 1024px) 400px, 90vw" className="w-full max-w-[25rem] rounded-lg shadow-[0_24px_60px_-20px_rgb(20_40_45/.45)]" /><figcaption className="mt-4 text-base text-slate">{features.imageCaption}</figcaption></figure>
          </div>
        </section>

        <section data-pipe="left" aria-labelledby="results-title" className="band bg-[#e7eef0]">
          <div className="wrap">
            <h2 id="results-title" className="title max-w-[17ch]">{results.title}</h2>
            <p className="mb-14 mt-6 max-w-[60ch]">{results.text}</p>
            <ResultsChart />
            <p className="mt-8"><Link href="/research" className="link font-semibold">Read the method and limits</Link></p>
          </div>
        </section>

        <section data-pipe="right" aria-labelledby="who-title" className="band">
          <div className="wrap">
            <h2 id="who-title" className="title mb-14">{audience.title}</h2>
            <ul className="grid gap-10 lg:grid-cols-3 lg:gap-14">{audience.list.map((a) => <li key={a.name}><h3 className="text-2xl sm:text-3xl">{a.name}</h3><p className="mt-3 max-w-[40ch]">{a.text}</p></li>)}</ul>
          </div>
        </section>

        <section data-pipe="left" aria-labelledby="road-title" className="band">
          <div className="wrap">
            <h2 id="road-title" className="title mb-14">{roadmap.title}</h2>
            <ol className="grid gap-10 lg:grid-cols-[2fr_1.2fr_1.2fr] lg:gap-3">
              {roadmap.stages.map((s, i) => (
                <li key={s.name}>
                  <div aria-hidden="true" className={`mb-5 h-4 rounded-sm border-2 border-teal ${i === 0 ? "bg-teal" : i === 1 ? "bg-[linear-gradient(90deg,#0b5d63_28%,transparent_28%)]" : "border-dashed"}`} />
                  <h3 className="text-2xl sm:text-3xl">{s.name}</h3>
                  <ul className={`mt-4 grid gap-x-8 gap-y-1.5 ${i === 0 ? "sm:grid-cols-2" : ""}`}>{s.items.map((t) => <li key={t}>{t}</li>)}</ul>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section data-pipe="right" aria-labelledby="team-title" className="band bg-[#e7eef0]">
          <div className="wrap">
            <h2 id="team-title" className="title mb-10">{team.title}</h2>
            <TeamList />
            <p className="mt-8 text-xl"><span className="font-semibold">{team.supervisor.label}: {team.supervisor.name}</span><br />{team.department}, {team.university}</p>
          </div>
        </section>

        <section id="contact" data-pipe="left" aria-labelledby="contact-title" className="band">
          <div className="wrap grid gap-12 lg:grid-cols-2 lg:gap-20">
            <div><h2 id="contact-title" className="title">{contact.title}</h2><p className="mt-6 max-w-[42ch] text-xl leading-snug">{contact.text}</p><p className="mt-8"><Link href="/twin" className="link font-semibold">{cta.twin}</Link></p></div>
            <ContactForm />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
