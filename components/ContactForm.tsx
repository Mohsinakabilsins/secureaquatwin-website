"use client";
import { useState } from "react";
import { contact, links, site } from "@/lib/content";

type Errors = { name?: string; email?: string; message?: string };
export function ContactForm() {
  const [err, setErr] = useState<Errors>({});
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form), v = (k: string) => String(f.get(k) ?? "").trim(), x: Errors = {};
    if (!v("name")) x.name = "Enter your name."; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) x.email = "Enter an email address like name@example.com."; if (v("message").length < 10) x.message = "Write at least 10 characters.";
    setErr(x); const bad = Object.keys(x)[0]; if (bad) { form.querySelector<HTMLElement>(`[name=${bad}]`)?.focus(); return; }
    location.href = `mailto:${links.contactEmail ?? ""}?subject=${encodeURIComponent(`${site.name}: message from ${v("name")}`)}&body=${encodeURIComponent(`${v("message")}\n\n${v("name")}\n${v("email")}`)}`;
  };
  const field = (k: keyof Errors, label: string, rest: React.InputHTMLAttributes<HTMLInputElement> & { area?: boolean }) => {
    const { area, ...p } = rest, c = `mt-2 block w-full rounded-lg border-2 bg-white px-4 py-3 text-ink ${err[k] ? "border-alarm" : "border-slate"}`, a = { id: k, name: k, required: true, "aria-invalid": !!err[k], "aria-describedby": err[k] ? `${k}-e` : undefined };
    return <div><label htmlFor={k} className="font-semibold">{label}</label>{area ? <textarea {...a} rows={5} className={c} /> : <input {...a} {...p} className={c} />}{err[k] && <p id={`${k}-e`} className="mt-1.5 text-base font-semibold text-alarm">{err[k]}</p>}</div>;
  };
  return (
    <form noValidate onSubmit={submit} className="grid gap-6">
      {field("name", "Your name", { type: "text", autoComplete: "name" })}
      {field("email", "Your email", { type: "email", autoComplete: "email" })}
      {field("message", "Message", { area: true })}
      <div><button type="submit" className="btn btn-main">{contact.button}</button><p className="mt-3 text-base text-slate">{links.contactEmail ? contact.opens : contact.noEmail}</p></div>
    </form>
  );
}
