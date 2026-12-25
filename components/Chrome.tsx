import Link from "next/link";
import Image from "next/image";
import { cta, links, nav, site, team } from "@/lib/content";

export function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
      <path d="M8 4v9a4 4 0 0 0 4 4h8a4 4 0 0 1 4 4v7" fill="none" stroke="#0b5d63" strokeWidth="5" strokeLinecap="round" />
      <circle cx="24" cy="7" r="3.5" fill="#0b5d63" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper">
      <a href="#content" className="btn btn-main absolute left-2 top-2 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className="wrap flex min-h-16 flex-wrap items-center gap-x-7 !pl-5 lg:!pl-20">
        <Link href="/" className="mr-auto flex min-h-12 items-center gap-2.5 text-lg font-bold tracking-tight"><Mark />{site.name}</Link>
        <nav aria-label="Main" className="order-3 flex w-full gap-6 text-base sm:order-none sm:w-auto">
          {nav.map((n) => <Link key={n.href} href={n.href} className="flex min-h-11 items-center hover:underline hover:underline-offset-4">{n.label}</Link>)}
        </nav>
        <Link href="/#contact" className="flex min-h-11 items-center text-base font-semibold text-teal hover:underline hover:underline-offset-4">Contact</Link>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="on-dark relative z-30 bg-ink text-white">
      <div className="wrap grid gap-10 py-14 !pl-5 sm:grid-cols-[1fr_auto] lg:!pl-20">
        <div className="flex max-w-xl items-start gap-5">
          <Image src="/images/uet-logo.png" alt="UET Peshawar logo" width={72} height={72} className="rounded-full bg-white" />
          <p className="text-base text-white/85">{site.name} is a Final Year Project at the {team.department}, {team.university}. Supervised by {team.supervisor.name}.</p>
        </div>
        <ul className="grid gap-1 text-base sm:text-right">
          {nav.map((n) => <li key={n.href}><Link className="link inline-flex min-h-9 items-center" href={n.href}>{n.label}</Link></li>)}
          <li><a className="link inline-flex min-h-9 items-center" href={links.twinDirect} target="_blank" rel="noreferrer">{cta.newTab}: 3D twin</a></li>
          {links.github && <li><a className="link inline-flex min-h-9 items-center" href={links.github} target="_blank" rel="noreferrer">Source code on GitHub</a></li>}
        </ul>
      </div>
    </footer>
  );
}
