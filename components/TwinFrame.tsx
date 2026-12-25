"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { cta, links, twin } from "@/lib/content";

/** Poster first. The 3D app is requested only after the click, and only where the 1100px frame fits. */
export function TwinFrame({ full = false, panel }: { full?: boolean; panel?: React.ReactNode }) {
  const [on, setOn] = useState(false), [ready, setReady] = useState(false), box = useRef<HTMLDivElement>(null);
  const size = full ? "min-h-[60svh] twin:h-[calc(100svh-4rem)] twin:min-h-[700px]" : "aspect-[4/3] sm:aspect-video twin:aspect-auto twin:h-[max(700px,80svh)] rounded-lg";
  return (
    <div>
      <div ref={box} className={`relative w-full overflow-hidden bg-mist ${size}`}>
        {on ? (
          <>
            <iframe src={links.twinEmbed} title="SecureAquaTwin 3D digital twin" allow="fullscreen" allowFullScreen onLoad={() => setReady(true)} className="absolute inset-0 h-full w-full border-0" />
            {!ready && <p role="status" className="absolute inset-0 grid place-items-center bg-mist p-6 text-center text-xl font-semibold">Loading the 3D twin…</p>}
          </>
        ) : (
          <>
            <Image src="/images/twin-screen.webp" alt="The digital twin during a simulated incident: contaminated streets in red, alarms at the monitoring points and a ranked list of likely sources" fill sizes="(min-width: 1360px) 1200px, 100vw" className="object-cover" priority={full} />
            <div className="absolute inset-0 bg-ink/35" />
            <div className="absolute inset-0 grid place-items-center p-5">
              <button type="button" onClick={() => setOn(true)} className="btn btn-light hidden !min-h-16 !px-9 text-xl twin:inline-flex">{cta.start}</button>
              <a href={links.twinDirect} target="_blank" rel="noreferrer" className="btn btn-light !min-h-14 text-lg twin:hidden">{cta.start}</a>
            </div>
          </>
        )}
        {panel}
      </div>
      <div className={`mt-4 flex flex-wrap items-center gap-x-7 gap-y-1 text-base ${full ? "px-5" : ""}`}>
        <p className="w-full twin:hidden">{twin.smallScreen}</p>
        {on && <button type="button" onClick={() => box.current?.requestFullscreen?.().catch(() => window.open(links.twinDirect, "_blank", "noopener"))} className="link hidden min-h-11 cursor-pointer items-center font-semibold twin:inline-flex">Full screen</button>}
        <a href={links.twinDirect} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center font-semibold">{cta.newTab}</a>
        {links.demoVideo && <a href={links.demoVideo} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center font-semibold">Watch the demo video</a>}
      </div>
    </div>
  );
}
