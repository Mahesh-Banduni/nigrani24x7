"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { AuthShell } from "@/components/auth/auth-shell";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          password,
          organizationName: organizationName || undefined,
        }),
      });
      await signIn("credentials", {
        email,
        password,
        redirect: false,
      }).catch(() => {});
      router.push("/monitors/new");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to register");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      sceneId="auth-register"
      sceneAlt="Nigrani24x7 three-step quickstart onboarding preview for website, API, and cron monitoring"
      eyebrow="Start Free"
      panelTitle="Add your first monitor in under 60 seconds."
      panelDescription="Create a workspace for your websites, REST APIs, and scheduled jobs. Invite your team and publish a branded status page whenever you're ready."
      highlights={[
        "5 free monitors included",
        "No credit card required",
        "Protected by default",
      ]}
    >
      <div className="rounded-2xl border border-white/[0.08] bg-[#0B0E12]/90 p-7 shadow-[0_24px_80px_-32px_rgba(0,0,0,0.85)] backdrop-blur sm:p-8">
        <span className="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
          Free forever plan
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-white">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Start monitoring websites, APIs, and cron jobs in seconds.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-6 space-y-3.5">
          <div>
            <label
              htmlFor="register-name"
              className="block text-xs font-medium text-zinc-300"
            >
              Your name
            </label>
            <div className="relative mt-1.5">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="register-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#07090C] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="Aarav Sharma"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-org"
              className="block text-xs font-medium text-zinc-300"
            >
              Workspace / Organization{" "}
              <span className="text-zinc-500">(optional)</span>
            </label>
            <div className="relative mt-1.5">
              <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="register-org"
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#07090C] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="Acme Studio"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-xs font-medium text-zinc-300"
            >
              Work email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="register-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#07090C] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="you@company.com"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-xs font-medium text-zinc-300"
            >
              Password <span className="text-zinc-500">(min 8 chars)</span>
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#07090C] py-2.5 pr-10 pl-10 text-sm text-white placeholder:text-zinc-600 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500 transition hover:text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary mt-2 w-full py-2.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating workspace..." : "Create free account"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-400">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-emerald-400 hover:text-emerald-300 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
