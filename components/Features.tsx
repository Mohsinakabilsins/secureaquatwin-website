"use client";
import Image from "next/image";
import { useState } from "react";
import { features } from "@/lib/content";

export function Features() {
  const [on, setOn] = useState(0), pic = (i: number, cls: string) => { const f = features.list[i]; return <Image src={f.image} alt={f.alt} width={1700} height={1020} sizes="(min-width: 1360px) 780px, 95vw" className={cls} />; };
  return (
    <div className="grid gap-10 lg:grid-cols-[23rem_1fr] lg:gap-14">
      <ul>
        {features.list.map((f, i) => (
          <li key={f.name} className="border-t border-rule last:border-b">
            <button type="button" aria-expanded={on === i} aria-controls={`f${i}`} onClick={() => setOn(i)} className={`flex min-h-14 w-full cursor-pointer items-center gap-4 py-2 text-left text-xl font-semibold leading-tight transition-colors ${on === i ? "text-teal" : "text-ink hover:text-teal"}`}>
              <span aria-hidden="true" className={`h-1.5 shrink-0 rounded-full bg-teal transition-[width] duration-300 ${on === i ? "w-9" : "w-0"}`} />{f.name}
            </button>
            <div id={`f${i}`} className={`grid transition-[grid-template-rows] duration-300 ${on === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}><div className="overflow-hidden" inert={on !== i}><p className="pb-5 leading-snug lg:pl-[3.25rem]">{f.text}</p>{on === i && pic(i, "mb-6 w-full rounded-lg lg:hidden")}</div></div>
          </li>
        ))}
      </ul>
      <div className="relative hidden aspect-[5/3] self-center overflow-hidden rounded-xl bg-mist shadow-[0_40px_80px_-30px_rgb(6_38_42/.55)] lg:block">
        {features.list.map((f, i) => <div key={f.name} aria-hidden={on !== i} className={`absolute inset-0 transition-[clip-path] duration-500 ease-out ${on === i ? "z-10 [clip-path:inset(0)]" : "[clip-path:inset(0_0_100%_0)]"}`}>{pic(i, "h-full w-full object-cover")}</div>)}
      </div>
    </div>
  );
}
