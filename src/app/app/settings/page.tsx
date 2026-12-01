"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Cloud,
  Database,
  Download,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import { PageHeader, Select, Spinner, Modal, useToast } from "@/components/ui";
import { AI_SETUP_STEPS } from "@/lib/tools";
import { SETUP_STEPS } from "@/lib/supabase/config";
import { downloadFile, slugify } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

export default function SettingsPage() {
  const { mode, email, profile, ai, projects, outputs, saveProfile, signOut } = useWorkspace();
  const { toast } = useToast();
  const router = useRouter();

  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [focus, setFocus] = useState("Creative studio");
  const [saving, setSaving] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setName(profile.name);
    setHandle(profile.handle);
    setFocus(profile.focus || "Creative studio");
  }, [profile]);

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "light" ? "light" : "dark");
  }, []);

  function applyTheme(next: "dark" | "light") {
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("orbit-theme", next);
    } catch {}
    setTheme(next);
  }

  async function saveProfileForm(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast("Names need at least 2 characters", "error");
      return;
    }
    setSaving(true);
    await saveProfile({ name: name.trim(), handle: slugify(handle) || slugify(name), focus });
    setSaving(false);
    toast("Profile saved");
  }

  function exportData() {
    downloadFile(
      "orbit-workspace-export.json",
      JSON.stringify({ profile, projects, outputs, exportedAt: new Date().toISOString() }, null, 2),
      "application/json",
    );
    toast("Workspace exported as JSON");
  }

  async function deleteAccount() {
    setDeleting(true);
    setDeleteError(null);
    try {
      if (mode === "demo") {
        try {
          localStorage.removeItem("orbit.demo.v1");
        } catch {}
        window.location.href = "/";
        return;
      }
      const res = await fetch("/api/account/delete", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setDeleteError(
          data?.code === "not_configured"
            ? "Account deletion needs SUPABASE_SERVICE_ROLE_KEY on the server. Add it to .env.local and restart — then deletion removes your auth user and all data."
            : (data?.error ?? "Could not delete the account. Try again."),
        );
        return;
      }
      router.replace("/");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" description="Profile, appearance, connections and account." />

      <div className="space-y-6">
        {/* Profile */}
        <section className="card p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <UserRound className="h-4 w-4 text-muted" strokeWidth={1.7} />
            <h2 className="text-[14px] font-medium">Profile</h2>
          </div>
          <form onSubmit={saveProfileForm} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-name" className="label">
                  Name
                </label>
                <input id="set-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="set-handle" className="label">
                  Handle
                </label>
                <input id="set-handle" className="input" value={handle} onChange={(e) => setHandle(e.target.value)} />
              </div>
            </div>
            <div>
              <label htmlFor="set-focus" className="label">
                What best describes you?
              </label>
              <Select
                id="set-focus"
                value={focus}
                onChange={setFocus}
                options={["Creative studio", "Solo founder", "Design team", "Content creator", "Student", "Just exploring"]}
              />
            </div>
            <button type="submit" className="btn btn-solid btn-sm" disabled={saving}>
              {saving ? <Spinner className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
              Save profile
            </button>
          </form>
        </section>

        {/* Appearance */}
        <section className="card p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <Palette className="h-4 w-4 text-muted" strokeWidth={1.7} />
            <h2 className="text-[14px] font-medium">Appearance</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => applyTheme("dark")}
              className={`flex flex-1 items-center justify-between rounded-xl border px-4 py-3 text-[12.5px] transition ${
                theme === "dark" ? "border-line/30 bg-line/[0.05] text-fg" : "border-line/10 text-muted hover:border-line/20"
              }`}
            >
              <span className="flex items-center gap-2">
                <Moon className="h-3.5 w-3.5" /> Dark
              </span>
              {theme === "dark" ? <Check className="h-3.5 w-3.5" /> : null}
            </button>
            <button
              onClick={() => applyTheme("light")}
              className={`flex flex-1 items-center justify-between rounded-xl border px-4 py-3 text-[12.5px] transition ${
                theme === "light" ? "border-line/30 bg-line/[0.05] text-fg" : "border-line/10 text-muted hover:border-line/20"
              }`}
            >
              <span className="flex items-center gap-2">
                <Sun className="h-3.5 w-3.5" /> Light
              </span>
              {theme === "light" ? <Check className="h-3.5 w-3.5" /> : null}
            </button>
          </div>
          <p className="mt-3 text-[11px] text-faint">Applies immediately and remembered on this device.</p>
        </section>

        {/* Connections */}
        <section id="connection" className="card scroll-mt-24 p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <Cloud className="h-4 w-4 text-muted" strokeWidth={1.7} />
            <h2 className="text-[14px] font-medium">Connections</h2>
            <span className={`chip ml-auto ${mode === "demo" ? "border-amber-400/25 text-amber-300" : "border-emerald-400/25 text-emerald-300"}`}>
              <span className={`size-2 shrink-0 rounded-full ${mode === "demo" ? "bg-amber-400" : "bg-emerald-400"}`} />
              {mode === "demo" ? "Demo workspace" : "Cloud workspace"}
            </span>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-line/10 p-4">
              <div className="flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-muted" />
                <p className="text-[12.5px] font-medium">Supabase — auth, database, storage</p>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                {mode === "cloud"
                  ? "Connected. Accounts, projects and outputs sync to your Supabase project with row-level security."
                  : "Not connected. The workspace is running entirely in this browser."}
              </p>
              {mode === "demo" ? (
                <ol className="mt-3 space-y-1 text-[11.5px] leading-relaxed text-faint">
                  {SETUP_STEPS.map((step, i) => (
                    <li key={step}>
                      {i + 1}. {step}
                    </li>
                  ))}
                </ol>
              ) : null}
            </div>

            <div className="rounded-xl border border-line/10 p-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-muted" />
                <p className="text-[12.5px] font-medium">AI provider</p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="chip">
                  <span className={`size-2 shrink-0 rounded-full ${ai.text ? "bg-emerald-400" : "bg-amber-400"}`} />
                  Text {ai.text ? `· ${ai.textModel}` : "not configured"}
                </span>
                <span className="chip">
                  <span className={`size-2 shrink-0 rounded-full ${ai.image ? "bg-emerald-400" : "bg-amber-400"}`} />
                  Image {ai.image ? `· ${ai.imageModel}` : "not configured"}
                </span>
              </div>
              {!ai.text || !ai.image ? (
                <ol className="mt-3 space-y-1 text-[11.5px] leading-relaxed text-faint">
                  {AI_SETUP_STEPS.map((step, i) => (
                    <li key={step}>
                      {i + 1}. {step}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-[11.5px] text-muted">
                  Keys live on the server only. Generations are real — nothing is simulated.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Account */}
        <section className="card p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-muted" strokeWidth={1.7} />
            <h2 className="text-[14px] font-medium">Account</h2>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line/10 px-4 py-3">
            <div>
              <p className="text-[12.5px]">{email ?? "Local demo session"}</p>
              <p className="mt-0.5 text-[10.5px] text-faint">
                {mode === "cloud" ? "Managed by Supabase Auth" : "No account — data stays in this browser"}
              </p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => void signOut()}>
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-ghost btn-sm" onClick={exportData}>
              <Download className="h-3.5 w-3.5" /> Export workspace (JSON)
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-3.5 w-3.5" /> Delete account
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-faint">
            Deleting your account removes your auth identity and every stored project, output and activity.
          </p>
        </section>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        description="This is permanent and cannot be undone."
        footer={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => setDeleteOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => void deleteAccount()} disabled={deleting}>
              {deleting ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
              Delete everything
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-red-300">
            {mode === "cloud"
              ? "Your account, all projects, outputs, activity and share links will be permanently deleted."
              : "This clears the local demo workspace in this browser. There is no cloud account to remove yet."}
          </div>
          {deleteError ? (
            <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-[12px] leading-relaxed text-red-300">
              {deleteError}
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
