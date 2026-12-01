"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Copy,
  Download,
  FolderKanban,
  History,
  KeyRound,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { TOOL_ICONS } from "@/components/app-shell";
import { downloadOutput, MarkdownLite, toolName } from "@/components/output-ui";
import { EmptyState, Select, Spinner, Tabs, useToast } from "@/components/ui";
import { AI_SETUP_STEPS, getTool } from "@/lib/tools";
import { copyText, timeAgo } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";
import type { Output } from "@/lib/types";

export default function ToolPage() {
  return (
    <Suspense fallback={null}>
      <ToolRoute />
    </Suspense>
  );
}

function ToolRoute() {
  const params = useParams<{ tool: string }>();
  const search = useSearchParams();
  return <ToolWorkbench key={`${params.tool}:${search.get("prompt") ?? ""}`} />;
}

function ToolWorkbench() {
  const params = useParams<{ tool: string }>();
  const search = useSearchParams();
  const tool = getTool(params.tool);
  const { projects, outputs, ai, addOutput } = useWorkspace();
  const { toast } = useToast();

  const [values, setValues] = useState<Record<string, string>>(() => {
    const seed: Record<string, string> = {};
    const prompt = search.get("prompt")?.trim();
    for (const f of tool?.fields ?? []) seed[f.name] = f.type === "select" ? (f.options?.[0] ?? "") : "";
    const firstFree = tool?.fields.find((f) => f.type !== "select");
    if (prompt && firstFree) seed[firstFree.name] = prompt;
    return seed;
  });
  const [projectId, setProjectId] = useState(search.get("project") ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; setup?: boolean } | null>(null);
  const [result, setResult] = useState<Output | null>(null);
  const [savedWarning, setSavedWarning] = useState(false);
  const [tab, setTab] = useState<"result" | "history">("result");

  const history = useMemo(() => outputs.filter((o) => o.tool === params.tool).slice(0, 8), [outputs, params.tool]);
  const historyTotal = outputs.filter((o) => o.tool === params.tool).length;

  if (!tool) {
    return (
      <div className="py-20 text-center">
        <p className="text-[14px] text-muted">That tool doesn&apos;t exist.</p>
        <Link href="/app" className="btn btn-ghost btn-sm mt-4">
          Back to overview
        </Link>
      </div>
    );
  }

  const Icon = TOOL_ICONS[tool.id];
  const providerReady = tool.kind === "image" ? ai.image : ai.text;
  const missing = tool.fields.filter((f) => f.type !== "select" && !values[f.name]?.trim());

  function deriveTitle() {
    const first = tool!.fields.find((f) => f.type !== "select");
    const raw = (first && values[first.name]) || "Untitled output";
    const clean = raw.split("\n")[0].trim().slice(0, 64);
    return clean || "Untitled output";
  }

  async function generate() {
    if (!tool || busy || !providerReady) return;
    setBusy(true);
    setError(null);
    setSavedWarning(false);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: tool.id, values }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (data?.code === "not_configured") {
          setError({ message: "AI provider is not configured on the server.", setup: true });
        } else if (res.status === 422 && Array.isArray(data?.fields)) {
          setError({ message: `Complete these fields: ${data.fields.join(", ")}.` });
        } else {
          setError({ message: data?.error ?? "The provider didn't respond. Try again." });
        }
        setTab("result");
        return;
      }
      if (!data?.content || !data?.kind) {
        setError({ message: "The provider returned an empty response. Try again." });
        setTab("result");
        return;
      }
      const saved = await addOutput({
        tool: tool.id,
        title: deriveTitle(),
        prompt: tool.buildPrompt(values),
        kind: data.kind,
        content: data.content,
        project_id: projectId || null,
      });
      setTab("result");
      if (saved) {
        setResult(saved);
        toast(projectId ? "Saved to workspace and attached to project" : "Saved to workspace history");
      } else {
        setResult({
          id: "ephemeral",
          tool: tool.id,
          title: deriveTitle(),
          prompt: tool.buildPrompt(values),
          kind: data.kind,
          content: data.content,
          project_id: null,
          created_at: new Date().toISOString(),
        });
        setSavedWarning(true);
        toast("Generated, but saving to the workspace failed", "error");
      }
    } catch {
      setError({ message: "Network error while contacting the AI route. Check your connection and retry." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 place-items-center rounded-[13px] border border-line/10 bg-surface shadow-hairline">
            <Icon className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.025em]">{tool.name}</h1>
            <p className="mt-0.5 max-w-xl text-[12.5px] leading-relaxed text-muted">{tool.description}</p>
          </div>
        </div>
        <span className="chip h-6">
          <span className={`size-2 shrink-0 rounded-full ${providerReady ? "bg-emerald-400" : "bg-amber-400"}`} />
          {providerReady ? `Connected · ${tool.kind === "image" ? ai.imageModel : ai.textModel}` : "AI not configured"}
        </span>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Form */}
        <div className="card h-fit p-5 lg:sticky lg:top-24">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void generate();
            }}
            className="space-y-4"
          >
            {tool.fields.map((field) => (
              <div key={field.name}>
                <label htmlFor={`f-${field.name}`} className="label">
                  {field.label}
                </label>
                {field.type === "textarea" ? (
                  <textarea
                    id={`f-${field.name}`}
                    className="input min-h-[92px] resize-y"
                    placeholder={field.placeholder}
                    value={values[field.name] ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                  />
                ) : field.type === "select" ? (
                  <Select
                    id={`f-${field.name}`}
                    value={values[field.name] ?? ""}
                    onChange={(v) => setValues((prev) => ({ ...prev, [field.name]: v }))}
                    options={field.options ?? []}
                  />
                ) : (
                  <input
                    id={`f-${field.name}`}
                    className="input"
                    placeholder={field.placeholder}
                    value={values[field.name] ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                  />
                )}
              </div>
            ))}

            <div>
              <label htmlFor="f-project" className="label">
                Save to project
              </label>
              <Select
                id="f-project"
                value={projectId}
                onChange={setProjectId}
                options={[
                  { value: "", label: "No project — history only" },
                  ...projects.filter((p) => !p.archived).map((p) => ({ value: p.id, label: p.name })),
                ]}
              />
            </div>

            <button type="submit" className="btn btn-solid w-full" disabled={busy || !providerReady || missing.length > 0}>
              {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />}
              {busy ? "Generating…" : tool.cta}
            </button>
            {!providerReady ? (
              <p className="text-center text-[11px] leading-relaxed text-amber-300/90">
                Add an AI provider key to enable generation — see the setup note on the right.
              </p>
            ) : missing.length > 0 ? (
              <p className="text-center text-[11px] text-faint">Fill in “{missing[0].label}” to continue.</p>
            ) : (
              <p className="text-center text-[11px] text-faint">Results are saved automatically with every run.</p>
            )}
          </form>
        </div>

        {/* Result / history */}
        <div className="min-w-0 space-y-4">
          <Tabs
            tabs={[
              { id: "result", label: "Result" },
              { id: "history", label: "History", count: historyTotal },
            ]}
            value={tab}
            onChange={(id) => setTab(id as "result" | "history")}
          />

          {tab === "result" ? (
            <div className="card min-h-[340px] p-5">
              {busy ? (
                <div className="space-y-3" aria-label="Generating">
                  <div className="skeleton h-4 w-2/5" />
                  <div className="skeleton h-3 w-full" />
                  <div className="skeleton h-3 w-11/12" />
                  <div className="skeleton h-3 w-4/5" />
                  <div className="skeleton h-3 w-full" />
                  <div className="skeleton h-3 w-3/4" />
                  <div className="skeleton h-3 w-2/3" />
                </div>
              ) : error?.setup || (!providerReady && !result) ? (
                <div className="mx-auto max-w-md py-6">
                  <div className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-amber-400/25 bg-amber-400/10">
                      <KeyRound className="h-4 w-4 text-amber-300" strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3 className="text-[13.5px] font-semibold">AI provider not connected</h3>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                        This tool calls a server-side AI endpoint. Until a provider key is set, nothing is generated — and nothing pretends to be.
                      </p>
                    </div>
                  </div>
                  <ol className="mt-4 space-y-1.5 rounded-[12px] border border-line/10 bg-line/[0.02] p-3.5 text-[12px] leading-relaxed text-muted">
                    {AI_SETUP_STEPS.map((step, i) => (
                      <li key={step} className="flex gap-2">
                        <span className="text-faint">{i + 1}.</span> {step}
                      </li>
                    ))}
                  </ol>
                  <button
                    className="btn btn-ghost btn-sm mt-4"
                    onClick={() => {
                      setError(null);
                      window.location.reload();
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Re-check after configuring
                  </button>
                </div>
              ) : error ? (
                <div className="mx-auto max-w-md py-8 text-center">
                  <span className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-red-500/25 bg-red-500/10">
                    <AlertTriangle className="h-4 w-4 text-red-400" />
                  </span>
                  <h3 className="mt-3 text-[13.5px] font-semibold">Generation failed</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{error.message}</p>
                  <button className="btn btn-solid btn-sm mt-4" onClick={() => void generate()} disabled={busy}>
                    <RotateCcw className="h-3.5 w-3.5" /> Retry
                  </button>
                </div>
              ) : result ? (
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line/10 pb-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold">{result.title}</p>
                      <p className="mt-0.5 text-[10.5px] text-faint">
                        {toolName(result.tool)} · {timeAgo(result.created_at)}
                        {savedWarning ? <span className="ml-2 text-amber-300">Not saved to history</span> : null}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={async () => {
                          const ok = await copyText(result.content);
                          toast(ok ? "Copied to clipboard" : "Copy failed", ok ? "ok" : "error");
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => downloadOutput(result)}>
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                      {result.id !== "ephemeral" ? (
                        <Link href={`/app/outputs/${result.id}`} className="btn btn-ghost btn-sm">
                          Open <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                  {result.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={result.content} alt={result.title} className="mx-auto w-full max-w-[560px] rounded-[12px] border border-line/10" />
                  ) : (
                    <MarkdownLite text={result.content} />
                  )}
                </div>
              ) : (
                <EmptyState
                  icon={<Sparkles className="h-5 w-5" strokeWidth={1.6} />}
                  title="Nothing generated yet"
                  body={
                    providerReady
                      ? `Fill the brief on the left and ${tool.cta.toLowerCase()}. Output appears here and lands in your history.`
                      : "This tool is ready — it just needs an AI provider key configured on the server."
                  }
                />
              )}
            </div>
          ) : (
            <div className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-[13px] font-semibold">
                  <History className="h-3.5 w-3.5 text-muted" /> {tool.name} history
                </h2>
                <span className="text-[10.5px] text-faint">{historyTotal} saved</span>
              </div>
              {history.length === 0 ? (
                <p className="py-10 text-center text-[12px] text-faint">Runs of this tool will collect here — click one to reopen it.</p>
              ) : (
                <div className="space-y-0.5">
                  {history.map((output) => (
                    <button
                      key={output.id}
                      onClick={() => {
                        setResult(output);
                        setSavedWarning(false);
                        setError(null);
                        setTab("result");
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-[9px] px-2.5 py-2.5 text-left transition-colors hover:bg-line/[0.04]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px]">{output.title}</span>
                        <span className="block text-[10.5px] text-faint">
                          {timeAgo(output.created_at)}
                          {output.project_id ? ` · ${projects.find((p) => p.id === output.project_id)?.name ?? "project"}` : ""}
                        </span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-faint" />
                    </button>
                  ))}
                </div>
              )}
              {projectId ? (
                <p className="mt-3 flex items-center gap-1.5 border-t border-line/10 pt-3 text-[10.5px] text-faint">
                  <FolderKanban className="h-3 w-3" />
                  New runs attach to “{projects.find((p) => p.id === projectId)?.name}”.
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
