"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AuthCard, FieldError } from "@/components/AuthCard";
import { Spinner } from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase/client";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/app";
  return value;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    setBusy(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) {
      setBusy(false);
      setError(
        authError.message === "Invalid login credentials"
          ? "That email and password combination doesn't match an account."
          : authError.message,
      );
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to pick up where you left off. Your projects, outputs and activity are waiting."
      footer={
        <>
          New to ORBIT?{" "}
          <Link href="/signup" className="text-fg underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            className="input mt-1.5"
            placeholder="you@studio.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">
              Password
            </label>
            <Link href="/forgot-password" className="text-[11.5px] text-faint hover:text-fg">
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            className="input mt-1.5"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <FieldError message={error} />
        <button type="submit" className="btn btn-solid w-full" disabled={busy}>
          {busy ? <Spinner /> : null}
          {busy ? "Signing in" : "Sign in"}
          {!busy ? <ArrowRight className="h-4 w-4" /> : null}
        </button>
      </form>
      <p className="mt-4 text-center text-[11.5px] leading-relaxed text-faint">
        Sessions are managed by Supabase Auth and refreshed securely on the server.
      </p>
    </AuthCard>
  );
}
