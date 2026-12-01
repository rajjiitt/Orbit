"use client";

import { useMemo } from "react";
import Link from "next/link";
import { FolderKanban, Sparkles, UserRound } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui";
import { useWorkspace } from "@/lib/workspace";
import { timeAgo } from "@/lib/utils";

export default function ActivityPage() {
  const { activities, projects } = useWorkspace();

  const groups = useMemo(() => {
    const map = new Map<string, typeof activities>();
    for (const item of activities) {
      const date = new Date(item.created_at);
      const now = new Date();
      const label =
        date.toDateString() === now.toDateString()
          ? "Today"
          : date.toDateString() === new Date(now.getTime() - 864e5).toDateString()
            ? "Yesterday"
            : date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
      map.set(label, [...(map.get(label) ?? []), item]);
    }
    return Array.from(map.entries());
  }, [activities]);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Activity" description="A running log of everything that happened in your workspace." />
      {activities.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" strokeWidth={1.6} />}
          title="No activity yet"
          body="Creating projects and generating outputs is recorded here automatically."
          action={
            <Link href="/app/projects" className="btn btn-ghost btn-sm">
              Create a project
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {groups.map(([label, items]) => (
            <section key={label}>
              <h2 className="mb-3 text-[11px] font-medium uppercase tracking-[0.15em] text-faint">{label}</h2>
              <div className="card divide-y divide-line/10">
                {items.map((item) => {
                  const project = item.project_id ? projects.find((p) => p.id === item.project_id) : null;
                  const Icon = item.kind === "output" ? Sparkles : item.kind === "account" ? UserRound : FolderKanban;
                  return (
                    <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line/10 bg-line/[0.02]">
                        <Icon className="h-3.5 w-3.5 text-muted" strokeWidth={1.7} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px]">{item.label}</p>
                        {project ? (
                          <Link href={`/app/projects/${project.id}`} className="text-[10.5px] text-faint hover:text-fg">
                            {project.name}
                          </Link>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-[10.5px] text-faint">{timeAgo(item.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
