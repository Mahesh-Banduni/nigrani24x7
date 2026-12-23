"use client";

import { useState } from "react";
import { ArrowRight, Mail } from "lucide-react";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subject = encodeURIComponent(
      `Nigrani24x7 inquiry${company ? ` — ${company}` : ""}`
    );
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nCompany: ${company || "—"}\n\n${message}`
    );
    window.location.href = `mailto:hello@nigrani24x7.com?subject=${subject}&body=${body}`;
    setOpened(true);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="surface-card rounded-2xl border-white/[0.08] bg-white/[0.025] p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-medium text-zinc-300">
            Your name
          </label>
          <input
            id="contact-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Morgan"
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#0A0E13] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/60 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-medium text-zinc-300">
            Work email
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#0A0E13] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/60 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="contact-company" className="block text-xs font-medium text-zinc-300">
          Company <span className="text-zinc-600">(optional)</span>
        </label>
        <input
          id="contact-company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Acme Inc."
          className="mt-2 w-full rounded-xl border border-white/10 bg-[#0A0E13] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/60 focus:outline-none"
        />
      </div>

      <div className="mt-5">
        <label htmlFor="contact-message" className="block text-xs font-medium text-zinc-300">
          How can we help?
        </label>
        <textarea
          id="contact-message"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your monitoring needs, plan questions, or custom domains..."
          className="mt-2 w-full rounded-xl border border-white/10 bg-[#0A0E13] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/60 focus:outline-none"
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn-primary">
          <Mail className="h-4 w-4" /> Send message <ArrowRight className="h-4 w-4" />
        </button>
        {opened && (
          <p className="text-xs text-emerald-300">
            Your email app should open with the message ready to send.
          </p>
        )}
      </div>
    </form>
  );
}
