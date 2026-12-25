import Image from "next/image";
import { team } from "@/lib/content";

export function TeamList() {
  return (
    <ul className="border-b border-rule">
      {team.members.map((m) => (
        <li key={m.id} className="grid items-baseline gap-x-10 gap-y-2 border-t border-rule py-7 lg:grid-cols-[1.15fr_1fr] lg:py-9">
          <h3 className="flex items-center gap-5 text-[clamp(2rem,4.6vw,4rem)]">{m.photo && <Image src={m.photo} alt="" width={96} height={96} className="size-20 rounded-lg object-cover" />}{m.name}</h3>
          <p className="text-lg leading-snug">{m.role}<span className="mt-1 block text-base text-slate">{m.id}</span></p>
        </li>
      ))}
    </ul>
  );
}
