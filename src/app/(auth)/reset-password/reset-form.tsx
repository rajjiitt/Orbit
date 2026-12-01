"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AuthCard, FieldError } from "@/components/AuthCard";
import { Spinner } from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export function ResetForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    setBusy(true);
    const { error: authError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (authError) {
      setError(
        authError.message.toLowerCase().includes("session")
          ? "This reset link has expired. Request a new one from the sign-in page."
          : authError.message,
      );
      return;
    }
    setDone(true);
    setTimeout(() => {
      router.replace("/app");
      router.refresh();
    }, 900);
  }

  if (done) {
    return (
      <AuthCard title="Password updated" subtitle="You're signed in. Taking you to your workspace…">
        <div className="flex justify-center py-6">
          <Spinner className="h-5 w-5" />
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Choose a new password"
      subtitle="Pick something you haven't used before. Minimum 8 characters."
      footer={
        <Link href="/login" className="text-fg underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="password" className="label">
            New password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            className="input mt-1.5"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="confirm" className="label">
            Confirm password
          </label>
          <input
            id="confirm"
            type="password"
            autoComplete="new-password"
            required
            className="input mt-1.5"
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        <FieldError message={error} />
        <button type="submit" className="btn btn-solid w-full" disabled={busy}>
          {busy ? <Spinner /> : null}
          {busy ? "Updating" : "Update password"}
          {!busy ? <ArrowRight className="h-4 w-4" /> : null}
        </button>
      </form>
    </AuthCard>
  );
}
