"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSession, signIn } from "next-auth/react";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";

export default function LoginPage() {
  const router = useRouter();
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
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (!result || result.error) {
        setError("Invalid email or password");
        return;
      }

      const session = await getSession();
      if (!session?.user) {
        setError("Sign in succeeded, but the session could not be loaded");
        return;
      }

      router.push(
        session.user.systemRole === "super_admin" ? "/admin" : "/dashboard"
      );
    } catch {
      setError("Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      sceneId="auth-login"
      sceneAlt="Nigrani24x7 live command console showing uptime metrics, monitor status, and security controls"
      eyebrow="Monitoring Console"
      panelTitle="Know before your customers do."
      panelDescription="Sign in to check live uptime across your websites, APIs, and scheduled cron jobs — with instant incident timelines and alert delivery logs."
      highlights={[
        "Two-strike failure detection",
        "Instant email & alert delivery",
        "Public status pages",
      ]}
    >
      <div className="rounded-2xl border border-white/[0.08] bg-[#0B0E12]/90 p-7 shadow-[0_24px_80px_-32px_rgba(0,0,0,0.85)] backdrop-blur sm:p-8">
        <span className="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
          Welcome back
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-white">
          Sign in to Nigrani24x7
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Access your workspace dashboard and incident console.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-zinc-300"
            >
              Work email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="login-email"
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
              htmlFor="login-password"
              className="block text-xs font-medium text-zinc-300"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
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
            {loading ? "Signing in..." : "Sign in"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-400">
          No account yet?{" "}
          <Link
            href="/register"
            className="font-medium text-emerald-400 hover:text-emerald-300 hover:underline"
          >
            Create one free
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
