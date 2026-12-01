"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FolderKanban, Plus, Search, Star } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui";
import { ProjectCard, ProjectFormDialog } from "@/components/project-ui";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

export default function ProjectsPage() {
  return (
    <Suspense fallback={null}>
      <ProjectsView />
    </Suspense>
  );
}

function ProjectsView() {
  const { projects } = useWorkspace();
  const params = useSearchParams();
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    if (params.get("new") === "1") setCreating(true);
  }, [params]);

  const folders = useMemo(() => Array.from(new Set(projects.map((p) => p.folder).filter(Boolean))).sort(), [projects]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return projects
      .filter((p) => (showArchived ? true : !p.archived))
      .filter((p) => (folder === "all" ? true : p.folder === folder))
      .filter((p) => (onlyFavorites ? p.favorite : true))
      .filter((p) =>
        needle ? `${p.name} ${p.description} ${p.tags.join(" ")}`.toLowerCase().includes(needle) : true,
      )
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }, [projects, q, folder, onlyFavorites, showArchived]);

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Every tool's output, organised the way you think."
        actions={
          <button className="btn btn-solid btn-sm" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> New project
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-[300px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search projects…"
            className="input !py-2 pl-9 text-[12.5px]"
            aria-label="Search projects"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            className={cn("chip transition", folder === "all" && "border-line/30 bg-line/[0.06] text-fg")}
            onClick={() => setFolder("all")}
          >
            All folders
          </button>
          {folders.map((f) => (
            <button
              key={f}
              className={cn("chip transition", folder === f && "border-line/30 bg-line/[0.06] text-fg")}
              onClick={() => setFolder(f)}
            >
              {f}
            </button>
          ))}
          <button
            className={cn("chip transition", onlyFavorites && "border-amber-300/30 bg-amber-300/10 text-amber-200")}
            onClick={() => setOnlyFavorites((v) => !v)}
          >
            <Star className="h-3 w-3" fill={onlyFavorites ? "currentColor" : "none"} /> Favorites
          </button>
          <button
            className={cn("chip transition", showArchived && "border-line/30 bg-line/[0.06] text-fg")}
            onClick={() => setShowArchived((v) => !v)}
          >
            Archived
          </button>
        </div>
      </div>

      <div className="mt-6">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" strokeWidth={1.6} />}
            title={projects.length === 0 ? "No projects yet" : "Nothing matches those filters"}
            body={
              projects.length === 0
                ? "Projects group outputs from any tool — a brief, a folder of drafts, a place to return to."
                : "Try a different search, folder or filter combination."
            }
            action={
              projects.length === 0 ? (
                <button className="btn btn-solid btn-sm" onClick={() => setCreating(true)}>
                  <Plus className="h-3.5 w-3.5" /> Create your first project
                </button>
              ) : (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setQ("");
                    setFolder("all");
                    setOnlyFavorites(false);
                  }}
                >
                  Clear filters
                </button>
              )
            }
          />
        ) : (
          <>
            <p className="mb-3 text-[11px] text-faint">
              {filtered.length} project{filtered.length === 1 ? "" : "s"}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </>
        )}
      </div>

      <ProjectFormDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
