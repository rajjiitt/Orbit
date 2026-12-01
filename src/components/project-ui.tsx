"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Copy,
  FolderOpen,
  MoreHorizontal,
  PencilLine,
  Star,
  Trash2,
} from "lucide-react";
import { ContextMenuArea, Modal, Menu, useToast } from "@/components/ui";
import { parseTags, timeAgo } from "@/lib/utils";
import type { Project } from "@/lib/types";
import { useWorkspace } from "@/lib/workspace";

export function ProjectCard({ project }: { project: Project }) {
  const { toggleFavorite, renameProject, duplicateProject, setArchived, deleteProject } = useWorkspace();
  const { toast } = useToast();
  const router = useRouter();
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState(project.name);

  useEffect(() => setName(project.name), [project.name]);

  const actions = useMemo(
    () => [
      { label: "Open", icon: <ArrowUpRight className="h-3.5 w-3.5" />, onClick: () => router.push(`/app/projects/${project.id}`) },
      { label: "Rename", icon: <PencilLine className="h-3.5 w-3.5" />, onClick: () => setRenaming(true) },
      { label: "Duplicate", icon: <Copy className="h-3.5 w-3.5" />, onClick: () => void duplicateProject(project.id).then(() => toast("Project duplicated")) },
      { type: "separator" as const },
      {
        label: project.archived ? "Restore" : "Archive",
        icon: project.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />,
        onClick: () =>
          void setArchived(project.id, !project.archived).then(() =>
            toast(project.archived ? "Project restored" : "Project archived", "info"),
          ),
      },
      { label: "Delete", icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: () => setDeleting(true) },
    ],
    [project.id, project.archived, duplicateProject, router, setArchived, toast],
  );

  return (
    <ContextMenuArea items={actions} className="card group relative flex flex-col p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line/20 hover:shadow-soft">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/app/projects/${project.id}`} className="min-w-0 flex-1" aria-label={`Open ${project.name}`}>
          <span className="flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.12em] text-faint">
            <FolderOpen className="h-3.5 w-3.5" strokeWidth={1.7} />
            {project.folder || "Inbox"}
            {project.archived ? <span className="text-amber-400/80">· archived</span> : null}
          </span>
          <h3 className="mt-2 truncate text-[14.5px] font-semibold tracking-[-0.01em]">{project.name}</h3>
        </Link>
        <div className="flex shrink-0 items-center">
          <button
            onClick={() => void toggleFavorite(project.id)}
            className={cnStar(project.favorite)}
            aria-label={project.favorite ? "Remove from favorites" : "Add to favorites"}
          >
            <Star className="h-4 w-4" fill={project.favorite ? "currentColor" : "none"} strokeWidth={1.6} />
          </button>
          <Menu
            items={actions}
            minWidth={190}
            trigger={
              <span className="grid h-7 w-7 place-items-center rounded-[7px] text-faint transition-colors hover:bg-line/[0.06] hover:text-fg" aria-label="Project actions">
                <MoreHorizontal className="h-4 w-4" />
              </span>
            }
          />
        </div>
      </div>

      <Link href={`/app/projects/${project.id}`} className="mt-2 block flex-1">
        <p className="line-clamp-2 min-h-[34px] text-[12.5px] leading-relaxed text-muted">
          {project.description || "No description yet — open the project to add context."}
        </p>
      </Link>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {project.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="chip text-[10px]">
              {tag}
            </span>
          ))}
          {project.tags.length > 3 ? <span className="text-[10px] text-faint">+{project.tags.length - 3}</span> : null}
        </div>
        <span className="shrink-0 text-[10.5px] text-faint">{timeAgo(project.updated_at)}</span>
      </div>

      <Modal
        open={renaming}
        onClose={() => setRenaming(false)}
        title="Rename project"
        description="The name updates everywhere, including activity history."
        footer={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => setRenaming(false)}>
              Cancel
            </button>
            <button
              className="btn btn-solid btn-sm"
              disabled={!name.trim()}
              onClick={async () => {
                await renameProject(project.id, name);
                setRenaming(false);
                toast("Project renamed");
              }}
            >
              Save name
            </button>
          </>
        }
      >
        <label htmlFor={`rename-${project.id}`} className="label">
          Project name
        </label>
        <input
          id={`rename-${project.id}`}
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && name.trim()) {
              void renameProject(project.id, name).then(() => {
                setRenaming(false);
                toast("Project renamed");
              });
            }
          }}
          autoFocus
        />
      </Modal>

      <Modal
        open={deleting}
        onClose={() => setDeleting(false)}
        title="Delete project?"
        description="This permanently removes the project and every output attached to it."
        footer={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => setDeleting(false)}>
              Cancel
            </button>
            <button
              className="btn btn-danger btn-sm"
              onClick={async () => {
                await deleteProject(project.id);
                setDeleting(false);
                toast("Project deleted", "info");
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete permanently
            </button>
          </>
        }
      >
        <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-red-300">
          <span className="font-medium">{project.name}</span> and its stored outputs will be deleted. This cannot be undone.
        </div>
      </Modal>
    </ContextMenuArea>
  );
}

function cnStar(favorite: boolean) {
  return `rounded-[7px] p-1.5 transition-colors ${favorite ? "text-amber-300" : "text-faint hover:text-fg"}`;
}

export function ProjectFormDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { projects, createProject } = useWorkspace();
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [folder, setFolder] = useState("Inbox");
  const [tags, setTags] = useState("");
  const [busy, setBusy] = useState(false);

  const folders = useMemo(() => Array.from(new Set(projects.map((p) => p.folder).filter(Boolean))), [projects]);

  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      setFolder("Inbox");
      setTags("");
      setBusy(false);
    }
  }, [open]);

  async function submit() {
    if (!name.trim() || busy) return;
    setBusy(true);
    const project = await createProject({
      name,
      description,
      folder: folder.trim() || "Inbox",
      tags: parseTags(tags),
    });
    setBusy(false);
    if (!project) {
      toast("Could not create the project — try again", "error");
      return;
    }
    onClose();
    toast("Project created");
    router.push(`/app/projects/${project.id}`);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New project"
      description="A project holds outputs from any tool — drafts, decks, posts, images."
      footer={
        <>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-solid btn-sm" onClick={submit} disabled={!name.trim() || busy}>
            Create project
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="new-project-name" className="label">
            Name
          </label>
          <input
            id="new-project-name"
            className="input"
            placeholder="e.g. Spring campaign"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void submit()}
            autoFocus
          />
        </div>
        <div>
          <label htmlFor="new-project-desc" className="label">
            Description <span className="text-faint">(optional)</span>
          </label>
          <textarea
            id="new-project-desc"
            className="input min-h-[70px] resize-y"
            placeholder="What is this project for?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="new-project-folder" className="label">
              Folder
            </label>
            <input
              id="new-project-folder"
              className="input [&::-webkit-calendar-picker-indicator]:hidden"
              list="orbit-folders"
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
            />
            <datalist id="orbit-folders">
              {folders.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            {folders.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {folders.slice(0, 4).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFolder(f)}
                    className="chip transition-colors hover:border-line/20 hover:text-fg"
                  >
                    {f}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div>
            <label htmlFor="new-project-tags" className="label">
              Tags <span className="text-faint">(comma separated)</span>
            </label>
            <input
              id="new-project-tags"
              className="input"
              placeholder="launch, copy"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
