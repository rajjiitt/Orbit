"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  FolderKanban,
  FolderTree,
  Layers,
  Plus,
  Sparkles,
  Star,
} from "lucide-react";
import { TOOL_ICONS } from "@/components/app-shell";
import { ProjectCard, ProjectFormDialog } from "@/components/project-ui";
import { EmptyState, StatusDot } from "@/components/ui";
import { TOOLS, type ToolId } from "@/lib/tools";
import { timeAgo } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

export default function DashboardPage() {
  const { ready, mode, profile, email, projects, outputs, activities, ai } = useWorkspace();
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (ready && !profile.onboarded) router.replace("/onboarding");
  }, [ready, profile.onboarded, router]);

  const active = useMemo(() => projects.filter((p) => !p.archived), [projects]);
  const recent = useMemo(
    () => [...active].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 4),
    [active],
  );
  const favorites = useMemo(() => active.filter((p) => p.favorite).slice(0, 3), [active]);
  const folders = useMemo(() => new Set(active.map((p) => p.folder).filter(Boolean)).size, [active]);

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-faint">{today}</p>
          <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.03em]">
            {greeting}
            {profile.name ? `, ${profile.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-1 text-[12.5px] text-muted">
            {active.length === 0
              ? "Your studio is empty — every orbit starts with one idea."
              : `${active.length} active project${active.length === 1 ? "" : "s"} · ${outputs.length} saved output${outputs.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <button className="btn btn-solid btn-sm" onClick={() => setCreating(true)}>
          <Plus className="h-3.5 w-3.5" />
          New project
        </button>
      </div>

      <PromptComposer />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={FolderKanban} label="Active projects" value={active.length} />
        <Stat icon={Layers} label="Saved outputs" value={outputs.length} />
        <Stat icon={Star} label="Favorites" value={active.filter((p) => p.favorite).length} />
        <Stat icon={FolderTree} label="Folders" value={folders} />
      </div>

      <div className="mt-9 grid gap-x-8 gap-y-9 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-10">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Recent projects</h2>
              <Link href="/app/projects" className="flex items-center gap-1 text-[12px] text-muted transition-colors hover:text-fg">
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {recent.length === 0 ? (
              <EmptyState
                icon={<FolderKanban className="h-5 w-5" strokeWidth={1.6} />}
                title="No projects yet"
                body="Group outputs from every tool into projects. Start one and your drafts will have a home."
                action={
                  <button className="btn btn-solid btn-sm" onClick={() => setCreating(true)}>
                    <Plus className="h-3.5 w-3.5" /> Create your first project
                  </button>
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {recent.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Quick tools</h2>
              <Link href="/app/tools/writer" className="flex items-center gap-1 text-[12px] text-muted transition-colors hover:text-fg">
                Open studio <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {TOOLS.map((tool) => {
                const Icon = TOOL_ICONS[tool.id];
                return (
                  <Link
                    key={tool.id}
                    href={`/app/tools/${tool.id}`}
                    className="card group flex items-start gap-3 p-4 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line/20 hover:shadow-soft"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line/10 bg-line/[0.03] text-muted transition-colors group-hover:text-fg">
                      <Icon className="h-4 w-4" strokeWidth={1.7} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-semibold">{tool.name}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-faint">{tool.tagline}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <div className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[13.5px] font-semibold">Profile</h2>
              <Link href="/app/settings" className="text-[11px] text-faint transition-colors hover:text-fg">
                Manage
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line/15 bg-elevated text-[13px] font-semibold uppercase">
                {(profile.name || email || "O").slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold">{profile.name || "Creator"}</p>
                <p className="truncate text-[11px] text-faint">
                  {profile.handle ? `@${profile.handle}` : email ?? "local session"}
                </p>
              </div>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              <span className="chip">{profile.focus || "Creative studio"}</span>
              <span className="chip">{mode === "cloud" ? "Cloud synced" : "Local demo"}</span>
            </div>
          </div>

          <div className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[13.5px] font-semibold">Usage</h2>
              <span className="text-[10.5px] text-faint">This workspace</span>
            </div>
            <dl className="space-y-3">
              <UsageRow label="Saved outputs" value={String(outputs.length)} />
              <UsageRow label="Active projects" value={String(active.length)} />
              <UsageRow label="Archive" value={String(projects.length - active.length)} />
              <div className="border-t border-line/10 pt-3">
                <ProviderRow label="Text generation" ready={ai.text} model={ai.textModel} />
                <ProviderRow label="Image generation" ready={ai.image} model={ai.imageModel} />
              </div>
            </dl>
            <p className="mt-3 text-[10.5px] leading-relaxed text-faint">
              No artificial limits — these numbers exist so you can see your own output grow.
            </p>
          </div>

          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13.5px] font-semibold">Favorites</h2>
              <Link href="/app/favorites" className="text-[11px] text-faint transition-colors hover:text-fg">
                View all
              </Link>
            </div>
            {favorites.length === 0 ? (
              <p className="py-4 text-center text-[12px] text-faint">Star a project and it will stay close, right here.</p>
            ) : (
              <ul className="space-y-0.5">
                {favorites.map((project) => (
                  <li key={project.id}>
                    <Link
                      href={`/app/projects/${project.id}`}
                      className="flex items-center justify-between gap-2 rounded-[9px] px-2 py-2 transition-colors hover:bg-line/[0.04]"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-[12.5px]">
                        <Star className="h-3.5 w-3.5 shrink-0 text-amber-300" fill="currentColor" />
                        <span className="truncate">{project.name}</span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[13.5px] font-semibold">Recent activity</h2>
              <Link href="/app/activity" className="text-[11px] text-faint transition-colors hover:text-fg">
                All
              </Link>
            </div>
            {activities.length === 0 ? (
              <p className="py-5 text-center text-[12px] text-faint">Nothing yet. Creating a project or generating an output will show up here.</p>
            ) : (
              <ul className="space-y-3">
                {activities.slice(0, 6).map((item) => (
                  <li key={item.id} className="flex gap-2.5">
                    <StatusDot tone="text-accent/70" className="mt-[6px] h-1.5 w-1.5" />
                    <div className="min-w-0">
                      <p className="text-[12px] leading-snug text-fg">{item.label}</p>
                      <p className="mt-0.5 text-[10.5px] text-faint">{timeAgo(item.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <ProjectFormDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

function PromptComposer() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [tool, setTool] = useState<ToolId>("writer");
  const ready = text.trim().length > 0;

  function submit() {
    if (!ready) return;
    router.push(`/app/tools/${tool}?prompt=${encodeURIComponent(text.trim())}`);
  }

  return (
    <div className="glass relative mt-7 rounded-[20px] p-1.5 shadow-soft">
      <div className="rounded-[15px]" style={{ background: "rgb(var(--surface) / 0.55)" }}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={3}
          placeholder="Describe what you want to create…"
          aria-label="Creative prompt"
          className="w-full resize-none bg-transparent px-4 pt-3.5 text-[14.5px] leading-relaxed outline-none placeholder:text-faint"
        />
        <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1 [mask-image:linear-gradient(to_right,black_calc(100%-18px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TOOLS.map((t) => {
              const Icon = TOOL_ICONS[t.id];
              const isActive = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTool(t.id)}
                  aria-pressed={isActive}
                  className={
                    "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium outline-none transition-colors duration-150 " +
                    (isActive
                      ? "border-accent/25 bg-accent/10 text-accent"
                      : "border-transparent text-muted hover:bg-line/[0.05] hover:text-fg")
                  }
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                  {t.name}
                </button>
              );
            })}
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden text-[10.5px] text-faint sm:block">
              <kbd className="kbd">↵</kbd> to start
            </span>
            <button
              type="button"
              onClick={submit}
              disabled={!ready}
              aria-label="Start creating with the selected tool"
              className="grid h-8 w-8 place-items-center rounded-full text-accent-fg shadow-sm transition-[background-color,opacity,transform] duration-200 hover:brightness-110 active:scale-95 disabled:opacity-35"
              style={{ background: "rgb(var(--accent))" }}
            >
              <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; label: string; value: number }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-muted">
        <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
      </div>
      <p className="mt-2.5 text-[22px] font-semibold leading-none tracking-[-0.02em]">{value}</p>
      <p className="mt-1.5 text-[11px] text-faint">{label}</p>
    </div>
  );
}

function UsageRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="text-[12px] font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function ProviderRow({ label, ready, model }: { label: string; ready: boolean; model?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="flex items-center gap-2 text-[12px] text-muted">
        <CheckCircle2 className={"h-3.5 w-3.5 " + (ready ? "text-emerald-400" : "text-faint")} strokeWidth={1.8} />
        {label}
      </span>
      <span className={"text-[11px] " + (ready ? "text-fg" : "text-faint")}>{ready ? model || "Connected" : "Not configured"}</span>
    </div>
  );
}
