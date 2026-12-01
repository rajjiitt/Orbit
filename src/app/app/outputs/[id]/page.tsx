"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Copy,
  Download,
  FolderKanban,
  Link2,
  Share2,
  Trash2,
} from "lucide-react";
import { TOOL_ICONS } from "@/components/app-shell";
import { MarkdownLite, downloadOutput, toolName } from "@/components/output-ui";
import { Modal, Select, useToast } from "@/components/ui";
import { PageTitle } from "@/components/page-title";
import { copyText, formatDate, timeAgo, uid } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

export default function OutputDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const { ready, outputs, projects, updateOutput, deleteOutput } = useWorkspace();
  const output = outputs.find((o) => o.id === params.id);
  const project = projectOf(projects, output?.project_id);

  const [title, setTitle] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const initialised = useRef<string | null>(null);

  useEffect(() => {
    if (!output || initialised.current === output.id) return;
    initialised.current = output.id;
    setTitle(output.title);
  }, [output]);

  if (ready && !output) {
    return (
      <div className="py-20 text-center">
        <p className="text-[14px] text-muted">This output no longer exists.</p>
        <Link href="/app" className="btn btn-ghost btn-sm mt-4">
          Back to overview
        </Link>
      </div>
    );
  }
  if (!output) return null;

  const Icon = TOOL_ICONS[output.tool as keyof typeof TOOL_ICONS] ?? FolderKanban;

  async function share() {
    const token = output!.share_token ?? uid().replace(/-/g, "").slice(0, 20);
    if (!output!.share_token) await updateOutput(output!.id, { share_token: token });
    const url = `${window.location.origin}/share/${token}`;
    const ok = await copyText(url);
    toast(
      ok
        ? "Share link copied — it opens a read-only page"
        : "Could not copy the link — open Share in a browser with clipboard access",
      ok ? "ok" : "error",
    );
  }

  return (
    <div>
      <PageTitle title={output.title} />
      <Link
        href={project ? `/app/projects/${project.id}` : "/app"}
        className="mb-5 inline-flex items-center gap-1.5 text-[12px] text-muted transition hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {project ? project.name : "Overview"}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-faint">
            <Icon className="h-3 w-3" strokeWidth={1.7} />
            {toolName(output.tool)} · {timeAgo(output.created_at)} · {formatDate(output.created_at)}
          </p>
          <input
            aria-label="Output title"
            className="mt-1.5 w-full bg-transparent text-[24px] font-semibold tracking-[-0.025em] outline-none"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            onBlur={() => {
              const clean = title.trim() || "Untitled output";
              if (clean !== output!.title) void updateOutput(output!.id, { title: clean });
              else setTitle(output!.title);
            }}
          />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              const ok = await copyText(output!.content);
              toast(ok ? "Copied to clipboard" : "Copy failed", ok ? "ok" : "error");
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => downloadOutput(output!)}>
            <Download className="h-3.5 w-3.5" /> Download
          </button>
          <button className="btn btn-solid btn-sm" onClick={() => void share()}>
            <Share2 className="h-3.5 w-3.5" /> Share
          </button>
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="card p-6">
          {output.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={output.content} alt={output.title} className="mx-auto w-full max-w-[640px] rounded-xl border border-line/10" />
          ) : (
            <MarkdownLite text={output.content} />
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h3 className="mb-3 text-[12.5px] font-medium">Organise</h3>
            <label htmlFor="out-project" className="label">
              Project
            </label>
            <Select
              id="out-project"
              className="text-[12.5px]"
              value={output.project_id ?? ""}
              onChange={(value) => {
                void updateOutput(output.id, { project_id: value || null });
                toast(value ? "Moved to project" : "Removed from project", "info");
              }}
              options={[
                { value: "", label: "No project" },
                ...projects.filter((p) => !p.archived).map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
            <p className="mt-3 text-[10.5px] leading-relaxed text-faint">
              Moving an output updates the project instantly — no extra save step.
            </p>
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-[12.5px] font-medium">Source brief</h3>
            <p className="whitespace-pre-wrap text-[11.5px] leading-relaxed text-muted">{output.prompt}</p>
          </div>

          <div className="card p-5">
            <h3 className="mb-2 text-[12.5px] font-medium">Sharing</h3>
            <p className="text-[11.5px] leading-relaxed text-muted">
              Share creates a read-only public page for this output.
              {output.share_token ? " A link has already been created." : ""}
            </p>
            <button className="btn btn-ghost btn-sm mt-3 w-full" onClick={() => void share()}>
              <Link2 className="h-3.5 w-3.5" /> Copy share link
            </button>
            {output.share_token ? (
              <Link href={`/share/${output.share_token}`} target="_blank" className="mt-2 flex items-center justify-center gap-1 text-[11px] text-faint hover:text-fg">
                Preview shared page <ArrowUpRight className="h-3 w-3" />
              </Link>
            ) : null}
          </div>

          <button className="btn btn-danger w-full btn-sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" /> Delete output
          </button>
        </aside>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete output?"
        description="This removes the output from your workspace and its project."
        footer={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => setDeleteOpen(false)}>
              Cancel
            </button>
            <button
              className="btn btn-danger btn-sm"
              onClick={async () => {
                await deleteOutput(output.id);
                toast("Output deleted", "info");
                router.push(project ? `/app/projects/${project.id}` : "/app");
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete permanently
            </button>
          </>
        }
      >
        <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-red-300">
          <span className="font-medium">{output.title}</span> will be deleted permanently.
          {output.share_token ? " Any share link will stop working." : ""}
        </div>
      </Modal>
    </div>
  );
}

function projectOf(projects: { id: string; name: string }[], id: string | null | undefined) {
  return id ? projects.find((p) => p.id === id) ?? null : null;
}
