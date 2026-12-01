"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Copy,
  Download,
  ImageIcon,
  Link2,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import { TOOL_ICONS } from "@/components/app-shell";
import { ContextMenuArea, Menu, Modal, StatusDot, useToast } from "@/components/ui";
import { cn, copyText, timeAgo, uid } from "@/lib/utils";
import type { Output } from "@/lib/types";
import { TOOLS } from "@/lib/tools";
import { useWorkspace } from "@/lib/workspace";

export function toolName(id: string) {
  return TOOLS.find((t) => t.id === id)?.name ?? id;
}

function renderInline(text: string, key: number) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return (
    <span key={key}>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) return <strong key={i} className="font-medium text-fg">{part.slice(2, -2)}</strong>;
        if (part.startsWith("`") && part.endsWith("`")) return <code key={i} className="rounded bg-line/[0.07] px-1 py-0.5 text-[12px]">{part.slice(1, -1)}</code>;
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
}

export function MarkdownLite({ text, className }: { text: string; className?: string }) {
  const blocks = useMemo(() => {
    const lines = text.replace(/\r\n/g, "\n").split("\n");
    const out: React.ReactNode[] = [];
    let list: string[] = [];
    let key = 0;

    const flushList = () => {
      if (!list.length) return;
      out.push(
        <ul key={`ul-${key++}`} className="my-3 space-y-1.5 pl-1">
          {list.map((item, i) => (
            <li key={i} className="flex gap-2.5 text-[13.5px] leading-relaxed text-muted">
              <StatusDot tone="text-faint" className="mt-[9px] h-1 w-1" />
              <span>{renderInline(item, i)}</span>
            </li>
          ))}
        </ul>,
      );
      list = [];
    };

    for (const raw of lines) {
      const line = raw.trimEnd();
      if (!line.trim()) {
        flushList();
        continue;
      }
      if (/^-{3,}$/.test(line.trim())) {
        flushList();
        out.push(<hr key={`hr-${key++}`} className="my-5 border-line/10" />);
        continue;
      }
      if (line.startsWith("# ")) {
        flushList();
        out.push(<h1 key={`h-${key++}`} className="mb-3 mt-6 text-[20px] font-semibold tracking-[-0.02em] text-fg first:mt-0">{renderInline(line.slice(2), key)}</h1>);
        continue;
      }
      if (line.startsWith("## ")) {
        flushList();
        out.push(<h2 key={`h-${key++}`} className="mb-2 mt-5 text-[16px] font-semibold tracking-[-0.01em] text-fg">{renderInline(line.slice(3), key)}</h2>);
        continue;
      }
      if (line.startsWith("### ")) {
        flushList();
        out.push(<h3 key={`h-${key++}`} className="mb-1.5 mt-4 text-[14px] font-semibold text-fg">{renderInline(line.slice(4), key)}</h3>);
        continue;
      }
      if (/^[-*] /.test(line)) {
        list.push(line.slice(2));
        continue;
      }
      if (/^\d+\.\s/.test(line)) {
        list.push(line.replace(/^\d+\.\s/, ""));
        continue;
      }
      if (line.startsWith("> ")) {
        flushList();
        out.push(
          <blockquote key={`q-${key++}`} className="my-3 border-l-2 border-line/25 pl-3 text-[13px] italic text-muted">
            {renderInline(line.slice(2), key)}
          </blockquote>,
        );
        continue;
      }
      flushList();
      out.push(<p key={`p-${key++}`} className="my-2.5 text-[13.5px] leading-relaxed text-muted">{renderInline(line, key)}</p>);
    }
    flushList();
    return out;
  }, [text]);

  return <div className={cn("max-w-none", className)}>{blocks}</div>;
}

export function OutputCard({ output }: { output: Output }) {
  const { updateOutput, deleteOutput } = useWorkspace();
  const { toast } = useToast();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const Icon = TOOL_ICONS[output.tool as keyof typeof TOOL_ICONS] ?? ImageIcon;

  async function share() {
    const token = output.share_token ?? uid().replace(/-/g, "").slice(0, 20);
    if (!output.share_token) await updateOutput(output.id, { share_token: token });
    const ok = await copyText(`${window.location.origin}/share/${token}`);
    toast(ok ? "Share link copied to clipboard" : "Couldn't copy the link", ok ? "ok" : "error");
  }

  const actions = [
    { label: "Open", icon: <ArrowUpRight className="h-3.5 w-3.5" />, onClick: () => router.push(`/app/outputs/${output.id}`) },
    {
      label: "Copy content",
      icon: <Copy className="h-3.5 w-3.5" />,
      onClick: async () => {
        const ok = await copyText(output.content);
        toast(ok ? "Copied to clipboard" : "Copy failed", ok ? "ok" : "error");
      },
    },
    { label: "Download", icon: <Download className="h-3.5 w-3.5" />, onClick: () => downloadOutput(output) },
    { label: "Share link", icon: <Link2 className="h-3.5 w-3.5" />, onClick: () => void share() },
    { type: "separator" as const },
    { label: "Delete", icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: () => setDeleting(true) },
  ];

  return (
    <ContextMenuArea
      items={actions}
      className="card group relative flex flex-col p-4 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line/20 hover:shadow-soft"
    >
      <div className="mb-3 flex items-center justify-between gap-2 text-[10.5px] font-medium uppercase tracking-[0.12em] text-faint">
        <span className="flex min-w-0 items-center gap-1.5">
          <Icon className="h-3 w-3 shrink-0" strokeWidth={1.7} />
          <span className="truncate">{toolName(output.tool)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <span className="normal-case tracking-normal">{timeAgo(output.created_at)}</span>
          <Menu
            items={actions}
            minWidth={190}
            trigger={
              <span className="grid h-6 w-6 place-items-center rounded-[6px] text-faint transition-colors hover:bg-line/[0.06] hover:text-fg" aria-label="Output actions">
                <MoreHorizontal className="h-3.5 w-3.5" />
              </span>
            }
          />
        </span>
      </div>

      <Link href={`/app/outputs/${output.id}`} className="flex flex-1 flex-col" aria-label={`Open ${output.title}`}>
        {output.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={output.content} alt={output.title} className="mb-3 aspect-video w-full rounded-[10px] border border-line/10 object-cover" />
        ) : null}
        <h3 className="line-clamp-1 text-[13.5px] font-semibold tracking-[-0.01em]">{output.title}</h3>
        {output.kind === "text" ? (
          <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-muted">
            {output.content.replace(/[#>*`-]/g, "").slice(0, 220)}
          </p>
        ) : (
          <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-muted">{output.prompt}</p>
        )}
      </Link>

      <Modal
        open={deleting}
        onClose={() => setDeleting(false)}
        title="Delete output?"
        description="This removes the saved output from your workspace and history."
        footer={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => setDeleting(false)}>
              Cancel
            </button>
            <button
              className="btn btn-danger btn-sm"
              onClick={async () => {
                await deleteOutput(output.id);
                setDeleting(false);
                toast("Output deleted", "info");
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete permanently
            </button>
          </>
        }
      >
        <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-red-300">
          <span className="font-medium">{output.title}</span>
          {output.share_token ? " and its share link" : ""} will be removed. This cannot be undone.
        </div>
      </Modal>
    </ContextMenuArea>
  );
}

export function outputSnippet(output: Output) {
  if (output.kind === "image") return output.prompt;
  return output.content.replace(/[#>*`]/g, "").replace(/\s+/g, " ").trim().slice(0, 180);
}

export function downloadOutput(output: Output) {
  if (output.kind === "image") {
    const a = document.createElement("a");
    a.href = output.content;
    a.download = `${output.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
    a.click();
    return;
  }
  const blob = new Blob([output.content], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${output.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.md`;
  a.click();
  URL.revokeObjectURL(url);
}
