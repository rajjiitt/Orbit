"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Copy,
  Download,
  FolderPlus,
  Layers,
  MoreHorizontal,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { TOOL_ICONS } from "@/components/app-shell";
import { OutputCard, toolName } from "@/components/output-ui";
import { EmptyState, Menu, Modal, useToast } from "@/components/ui";
import { PageTitle } from "@/components/page-title";
import { TOOLS } from "@/lib/tools";
import { downloadFile, parseTags, timeAgo } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const {
    ready,
    projects,
    outputs,
    updateProject,
    renameProject,
    duplicateProject,
    toggleFavorite,
    setArchived,
    deleteProject,
    updateOutput,
  } = useWorkspace();

  const project = projects.find((p) => p.id === params.id);

  const [description, setDescription] = useState("");
  const [folder, setFolder] = useState("");
  const [tags, setTags] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [attachOpen, setAttachOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const initialised = useRef<string | null>(null);
  const lastSaved = useRef<{ description: string; folder: string; tags: string } | null>(null);

  useEffect(() => {
    if (!project || initialised.current === project.id) return;
    initialised.current = project.id;
    lastSaved.current = {
      description: project.description,
      folder: project.folder,
      tags: project.tags.join(", "),
    };
    setName(project.name);
    setDescription(project.description);
    setFolder(project.folder);
    setTags(project.tags.join(", "));
  }, [project]);

  useEffect(() => {
    if (!project || !lastSaved.current) return;
    const snap = { description, folder, tags };
    const saved = lastSaved.current;
    if (saved.description === snap.description && saved.folder === snap.folder && saved.tags === snap.tags) {
      setStatus((s) => (s === "saving" ? "idle" : s));
      return;
    }
    setStatus("saving");
    const timer = setTimeout(async () => {
      await updateProject(project.id, {
        description: snap.description,
        folder: snap.folder.trim() || "Inbox",
        tags: parseTags(snap.tags),
      });
      lastSaved.current = snap;
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 1800);
    }, 700);
    return () => clearTimeout(timer);
  }, [description, folder, tags, project, updateProject]);

  const projectOutputs = useMemo(
    () => outputs.filter((o) => o.project_id === params.id).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [outputs, params.id],
  );
  const unattached = useMemo(() => outputs.filter((o) => !o.project_id), [outputs]);

  if (ready && !project) {
    return (
      <div className="py-20 text-center">
        <p className="text-[14px] text-muted">This project doesn&apos;t exist, or it was deleted.</p>
        <Link href="/app/projects" className="btn btn-ghost btn-sm mt-4">
          Back to projects
        </Link>
      </div>
    );
  }
  if (!project) return null;

  function exportProject() {
    const lines = [`# ${project!.name}`, "", project!.description || "", ""];
    for (const output of projectOutputs) {
      lines.push(`## ${output.title}`, "", `_${toolName(output.tool)} · ${new Date(output.created_at).toLocaleString()}_`, "", output.content, "");
    }
    downloadFile(
      `${project!.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.md`,
      lines.join("\n"),
      "text/markdown",
    );
    toast("Project exported as markdown");
  }

  return (
    <div>
      <PageTitle title={project.name} />
      <Link href="/app/projects" className="mb-5 inline-flex items-center gap-1.5 text-[12px] text-muted transition hover:text-fg">
        <ArrowLeft className="h-3.5 w-3.5" /> All projects
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.15em] text-faint">
            <span>{project.folder || "Inbox"}</span>
            <span>·</span>
            <span>Updated {timeAgo(project.updated_at)}</span>
            {status !== "idle" ? (
              <span className="text-emerald-400/90 normal-case tracking-normal">{status === "saving" ? "Saving…" : "Saved"}</span>
            ) : null}
          </div>
          <input
            aria-label="Project name"
            className="mt-1.5 w-full bg-transparent text-[26px] font-semibold tracking-[-0.03em] outline-none placeholder:text-faint"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            onBlur={() => {
              const clean = name.trim() || "Untitled project";
              if (clean !== project.name) void renameProject(project.id, clean);
              else setName(project.name);
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void toggleFavorite(project.id)}
            className={`btn btn-ghost btn-sm ${project.favorite ? "text-amber-300" : ""}`}
            aria-label={project.favorite ? "Unfavorite" : "Favorite"}
          >
            <Star className="h-4 w-4" fill={project.favorite ? "currentColor" : "none"} />
          </button>
          <Menu
            items={[
              { label: "Duplicate project", icon: <Copy className="h-3.5 w-3.5" />, onClick: () => void duplicateProject(project.id).then(() => toast("Project duplicated")) },
              { label: "Export as markdown", icon: <Download className="h-3.5 w-3.5" />, onClick: exportProject },
              {
                label: project.archived ? "Restore project" : "Archive project",
                icon: project.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />,
                onClick: () =>
                  void setArchived(project.id, !project.archived).then(() => {
                    toast(project.archived ? "Project restored" : "Project archived", "info");
                    if (!project.archived) router.push("/app/projects");
                  }),
              },
              { label: "Delete project", icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: () => setDeleteOpen(true) },
            ]}
            trigger={
              <span className="btn btn-ghost btn-sm" role="button" aria-label="Project actions">
                <MoreHorizontal className="h-4 w-4" />
              </span>
            }
          />
          <Menu
            align="right"
            items={TOOLS.map((tool) => ({
              label: `${tool.name} — ${tool.tagline}`,
              icon: (
                <span className="grid h-4 w-4 place-items-center">
                  {(() => {
                    const Icon = TOOL_ICONS[tool.id];
                    return <Icon className="h-3.5 w-3.5" />;
                  })()}
                </span>
              ),
              onClick: () => router.push(`/app/tools/${tool.id}?project=${project.id}`),
            }))}
            trigger={
              <span className="btn btn-solid btn-sm" role="button">
                <Plus className="h-3.5 w-3.5" /> Create output
              </span>
            }
          />
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_280px]">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[14px] font-medium">
              <Layers className="h-4 w-4 text-muted" /> Outputs
              <span className="text-faint">({projectOutputs.length})</span>
            </h2>
            <button className="btn btn-ghost btn-sm" onClick={() => setAttachOpen(true)}>
              <FolderPlus className="h-3.5 w-3.5" /> Attach existing
            </button>
          </div>
          {projectOutputs.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-5 w-5" strokeWidth={1.6} />}
              title="No outputs yet"
              body="Generate something with any tool and it can live here — or attach a saved output from your workspace."
              action={
                <Link href={`/app/tools/writer?project=${project.id}`} className="btn btn-solid btn-sm">
                  Start with Writer <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {projectOutputs.map((output) => (
                <OutputCard key={output.id} output={output} />
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h3 className="mb-3 text-[12.5px] font-medium">Details</h3>
            <div className="space-y-4">
              <div>
                <label htmlFor="proj-desc" className="label">
                  Description
                </label>
                <textarea
                  id="proj-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this project for?"
                  className="input min-h-[84px] resize-y text-[12.5px]"
                />
              </div>
              <div>
                <label htmlFor="proj-folder" className="label">
                  Folder
                </label>
                <input
                  id="proj-folder"
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  placeholder="Inbox"
                  className="input text-[12.5px]"
                />
              </div>
              <div>
                <label htmlFor="proj-tags" className="label">
                  Tags
                </label>
                <input
                  id="proj-tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="launch, copy"
                  className="input text-[12.5px]"
                />
              </div>
              <p className="text-[10.5px] leading-relaxed text-faint">Changes save automatically.</p>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={attachOpen}
        onClose={() => setAttachOpen(false)}
        title="Attach an output"
        description="Outputs that aren't in a project yet can be added here."
      >
        {unattached.length === 0 ? (
          <p className="py-6 text-center text-[12.5px] text-faint">
            Every saved output already belongs to a project.
          </p>
        ) : (
          <div className="max-h-[320px] space-y-1.5 overflow-y-auto">
            {unattached.map((output) => (
              <button
                key={output.id}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-line/10 px-3 py-2.5 text-left transition hover:border-line/25 hover:bg-line/[0.03]"
                onClick={async () => {
                  await updateOutput(output.id, { project_id: project!.id });
                  toast("Output attached to project");
                }}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px]">{output.title}</span>
                  <span className="block text-[10.5px] text-faint">{toolName(output.tool)} · {timeAgo(output.created_at)}</span>
                </span>
                <Plus className="h-3.5 w-3.5 shrink-0 text-faint" />
              </button>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete project?"
        description="This permanently removes the project and every output inside it."
        footer={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => setDeleteOpen(false)}>
              Cancel
            </button>
            <button
              className="btn btn-danger btn-sm"
              onClick={async () => {
                await deleteProject(project.id);
                toast("Project deleted", "info");
                router.push("/app/projects");
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete permanently
            </button>
          </>
        }
      >
        <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-red-300">
          <span className="font-medium">{project.name}</span> and {projectOutputs.length} output
          {projectOutputs.length === 1 ? "" : "s"} will be deleted. This cannot be undone.
        </div>
      </Modal>
    </div>
  );
}
