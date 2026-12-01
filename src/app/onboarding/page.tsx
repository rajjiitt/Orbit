"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";

import ThemeToggle from "@/components/ThemeToggle";
import { Select, Spinner } from "@/components/ui";
import { slugify } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

const FOCUS = ["Creative studio", "Solo founder", "Design team", "Content creator", "Student", "Just exploring"];

export default function OnboardingPage() {
  const { ready, profile, saveProfile, mode } = useWorkspace();
  const router = useRouter();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [handleTouched, setHandleTouched] = useState(false);
  const [focus, setFocus] = useState("Creative studio");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && profile.onboarded) router.replace("/app");
  }, [ready, profile.onboarded, router]);

  useEffect(() => {
    if (profile.name && !name) setName(profile.name);
    if (profile.handle && !handle) setHandle(profile.handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.name, profile.handle]);

  function onName(value: string) {
    setName(value);
    if (!handleTouched) setHandle(slugify(value));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError("Add your name — at least 2 characters.");
      return;
    }
    setBusy(true);
    await saveProfile({
      name: name.trim(),
      handle: (handle.trim() || slugify(name) || "creator").toLowerCase(),
      focus,
      onboarded: true,
    });
    router.replace("/app");
  }

  async function skip() {
    setBusy(true);
    await saveProfile({
      name: profile.name || "Creator",
      handle: profile.handle || `creator-${Math.floor(Math.random() * 900 + 100)}`,
      focus: profile.focus || "Creative studio",
      onboarded: true,
    });
    router.replace("/app");
  }

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Spinner className="h-5 w-5 text-muted" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="grid-lines pointer-events-none absolute inset-0 opacity-60" />
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-[520px] flex-col justify-center px-5 py-16">
        <div className="mb-8 flex items-center gap-2.5">
          <span className="text-[14px] font-medium tracking-[0.3em]">ORBIT</span>
          {mode === "demo" ? <span className="chip ml-auto">Demo mode</span> : null}
        </div>

        <h1 className="text-[30px] font-medium leading-tight tracking-[-0.02em]">
          Set up your studio
        </h1>
        <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
          A few details make the workspace yours. You can change them later in settings.
        </p>

        <form onSubmit={submit} noValidate className="mt-8 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ob-name" className="label">
                Your name
              </label>
              <input
                id="ob-name"
                className="input"
                placeholder="Alex Rivera"
                value={name}
                onChange={(e) => onName(e.target.value)}
                autoFocus
              />
            </div>
            <div>
              <label htmlFor="ob-handle" className="label">
                Handle
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13.5px] text-faint">@</span>
                <input
                  id="ob-handle"
                  className="input pl-8"
                  placeholder="alex"
                  value={handle}
                  onChange={(e) => {
                    setHandleTouched(true);
                    setHandle(slugify(e.target.value));
                  }}
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="ob-focus" className="label">
              What best describes you?
            </label>
            <Select id="ob-focus" value={focus} onChange={setFocus} options={FOCUS} />
          </div>

          {error ? (
            <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-300">
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn btn-solid w-full" disabled={busy}>
            {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />}
            {busy ? "Preparing workspace" : "Enter workspace"}
            {!busy ? <ArrowRight className="h-4 w-4" /> : null}
          </button>
          <button type="button" onClick={skip} disabled={busy} className="btn btn-ghost w-full btn-sm">
            Skip for now
          </button>
        </form>

        <p className="mt-8 text-[11px] leading-relaxed text-faint">
          {mode === "demo"
            ? "Demo mode keeps everything in this browser until Supabase is connected."
            : "Your profile is stored in your Supabase project and visible only to you."}
        </p>
      </div>
    </div>
  );
}
