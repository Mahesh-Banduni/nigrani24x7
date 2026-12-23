"use client";

import { useState } from "react";
import { Bell, Mail } from "lucide-react";

export function SubscribeForm({ domain }: { domain: string }) {
  const [email, setEmail] = useState("");
  const [opened, setOpened] = useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subject = encodeURIComponent(`Subscribe to ${domain} status updates`);
    const body = encodeURIComponent(
      `Please subscribe ${email} to status updates for ${domain}.`
    );
    window.location.href = `mailto:status@${domain}?subject=${subject}&body=${body}`;
    setOpened(true);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-emerald-500/20 bg-[#0C1613] p-6 sm:p-8"
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
        <Bell className="h-4 w-4" /> Stay in the loop
      </div>
      <h3 className="mt-3 text-xl font-semibold text-white">
        Get notified when status changes
      </h3>
      <p className="mt-2 text-sm text-zinc-400">
        Receive an email whenever an incident opens or is resolved.
      </p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          aria-label="Email for status updates"
          className="flex-1 rounded-xl border border-white/10 bg-[#080C10] px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/60 focus:outline-none"
        />
        <button type="submit" className="btn-primary shrink-0">
          <Mail className="h-4 w-4" /> Subscribe
        </button>
      </div>
      {opened && (
        <p className="mt-3 text-xs text-emerald-300">
          Your email app will open with the subscription request ready to send.
        </p>
      )}
    </form>
  );
}
