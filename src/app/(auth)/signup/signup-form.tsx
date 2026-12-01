"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, MailCheck } from "lucide-react";
import { AuthCard, FieldError } from "@/components/AuthCard";
import { Spinner } from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { slugify } from "@/lib/utils";

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError("Tell us what to call you — at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    setBusy(true);
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name: name.trim(), handle: slugify(name) || "creator" },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/app`,
      },
    });
    if (authError) {
      setBusy(false);
      setError(authError.message);
      return;
    }
    if (!data.session) {
      setBusy(false);
      setAwaitingConfirmation(true);
      return;
    }
    router.replace("/onboarding");
    router.refresh();
  }

  if (awaitingConfirmation) {
    return (
      <AuthCard
        title="Check your inbox"
        subtitle="We sent a confirmation link to finish setting up your workspace."
        footer={
          <Link href="/login" className="text-fg underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        }
      >
        <div className="flex flex-col items-center py-4 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-bg/60">
            <MailCheck className="h-5 w-5 text-muted" strokeWidth={1.6} />
          </span>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            Confirmation sent to <span className="text-fg">{email}</span>. Open the
            link and you&apos;ll land straight in your new workspace.
          </p>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Create your workspace"
      subtitle="A studio for every idea: projects, AI tools and outputs in one place."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-fg underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="name" className="label">
            Your name
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            required
            className="input mt-1.5"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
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
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            className="input mt-1.5"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <FieldError message={error} />
        <button type="submit" className="btn btn-solid w-full" disabled={busy}>
          {busy ? <Spinner /> : null}
          {busy ? "Creating workspace" : "Create workspace"}
          {!busy ? <ArrowRight className="h-4 w-4" /> : null}
        </button>
      </form>
      <p className="mt-4 text-center text-[11.5px] leading-relaxed text-faint">
        Your data is stored in your own Supabase project, protected by row-level
        security.
      </p>
    </AuthCard>
  );
}
