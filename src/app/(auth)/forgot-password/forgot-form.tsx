"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { AuthCard, FieldError } from "@/components/AuthCard";
import { Spinner } from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    setBusy(true);
    const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setBusy(false);
    if (authError) {
      setError(authError.message);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <AuthCard
        title="Link sent"
        subtitle="If an account exists for that address, a reset link is on its way."
        footer={
          <Link href="/login" className="inline-flex items-center gap-1.5 text-fg hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
          </Link>
        }
      >
        <div className="flex flex-col items-center py-4 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-bg/60">
            <MailCheck className="h-5 w-5 text-muted" strokeWidth={1.6} />
          </span>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            Check <span className="text-fg">{email}</span> and open the link to choose a
            new password.
          </p>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter the email tied to your workspace and we'll send a secure reset link."
      footer={
        <Link href="/login" className="inline-flex items-center gap-1.5 text-fg hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>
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
        <FieldError message={error} />
        <button type="submit" className="btn btn-solid w-full" disabled={busy}>
          {busy ? <Spinner /> : null}
          {busy ? "Sending link" : "Send reset link"}
        </button>
      </form>
    </AuthCard>
  );
}
