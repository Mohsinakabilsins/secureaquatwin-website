"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cta, links, nav, site, team } from "@/lib/content";

export function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
      <path d="M8 4v9a4 4 0 0 0 4 4h8a4 4 0 0 1 4 4v7" fill="none" stroke="#0b5d63" strokeWidth="5" strokeLinecap="round" />
      <circle cx="24" cy="7" r="3.5" fill="#0b5d63" />
    </svg>
  );
}

/** Stays out of the way: hides while you scroll down, returns when you scroll up. */
export function Header() {
  const [away, setAway] = useState(false), [open, setOpen] = useState(false), last = useRef(0);
  useEffect(() => { const f = () => { const y = scrollY; if (Math.abs(y - last.current) > 8) { setAway(y > last.current && y > 160); if (y > last.current) setOpen(false); last.current = y; } }; addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  return (
    <header onFocus={() => setAway(false)} className={`fixed inset-x-0 top-0 z-50 bg-paper/[.985] transition-transform duration-300 ${away ? "-translate-y-full" : ""}`}>
      <a href="#content" className="btn btn-main absolute left-2 top-2 z-10 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className="wrap flex h-16 items-center gap-x-7 !pl-5 lg:!pl-20">
        <Link href="/" className="mr-auto flex min-h-12 items-center gap-2.5 text-lg font-bold tracking-tight"><Mark />{site.name}</Link>
        <nav id="menu" aria-label="Main" className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-16 flex-col bg-paper px-5 pb-5 text-xl shadow-[0_30px_40px_-20px_rgb(20_40_45/.35)] md:static md:flex md:flex-row md:gap-7 md:p-0 md:text-base md:shadow-none`}>
          {[...nav, { href: "/#contact", label: "Contact" }].map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center underline-offset-4 hover:underline">{n.label}</Link>)}
        </nav>
        <Link href="/twin" className="btn btn-main !hidden !min-h-11 !px-5 text-base sm:!inline-flex">{cta.twin}</Link>
        <button type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="min-h-11 cursor-pointer rounded-lg border-2 border-ink px-4 text-base font-semibold md:hidden">{open ? "Close" : "Menu"}</button>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="on-dark relative z-30 bg-night text-white">
      <div className="wrap grid gap-10 pb-14 pt-10 !pl-5 md:grid-cols-[1fr_auto] lg:!pl-20">
        <div className="flex max-w-xl items-center gap-5">
          <Image src="/images/uet-logo.png" alt="UET Peshawar logo" width={76} height={76} className="shrink-0 rounded-full bg-white" />
          <p className="text-base text-white/85">Final Year Project, {team.department}, {team.university}. Supervised by {team.supervisor.name}.</p>
        </div>
        <ul className="flex flex-wrap items-center gap-x-7 gap-y-1 text-base">
          {nav.map((n) => <li key={n.href}><Link className="link inline-flex min-h-11 items-center" href={n.href}>{n.label}</Link></li>)}
          {links.github && <li><a className="link inline-flex min-h-11 items-center" href={links.github} target="_blank" rel="noreferrer">Source code</a></li>}
        </ul>
      </div>
    </footer>
  );
}
