import Image from "next/image";
import { team } from "@/lib/content";

export function TeamList() {
  return (
    <ul className="border-b border-rule">
      {team.members.map((m) => (
        <li key={m.id} className="grid grid-cols-[4.5rem_1fr] items-center gap-x-5 border-t border-rule py-5 sm:grid-cols-[5.5rem_1fr_1fr] sm:gap-x-8">
          {m.photo ? <Image src={m.photo} alt={m.name} width={88} height={88} className="aspect-square rounded-lg object-cover" /> : <span aria-hidden="true" className="grid aspect-square place-items-center rounded-lg bg-mist text-xl font-bold text-teal">{m.name.split(" ").map((w) => w[0]).join("")}</span>}
          <div><h3 className="text-xl sm:text-2xl">{m.name}</h3><p className="mt-1.5 text-base text-slate">{m.id}</p></div>
          <p className="col-start-2 mt-2 leading-snug sm:col-start-3 sm:mt-0">{m.role}</p>
        </li>
      ))}
    </ul>
  );
}
