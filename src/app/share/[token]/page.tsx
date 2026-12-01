"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Link2Off } from "lucide-react";

import { MarkdownLite, toolName } from "@/components/output-ui";
import { PageTitle } from "@/components/page-title";
import { Spinner } from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { formatDate } from "@/lib/utils";
import type { Output } from "@/lib/types";

type SharedOutput = Pick<Output, "title" | "content" | "kind" | "tool" | "created_at">;

export default function SharePage() {
  const params = useParams<{ token: string }>();
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  const [output, setOutput] = useState<SharedOutput | null>(null);

  useEffect(() => {
    const token = params.token;
    if (!token) {
      setState("missing");
      return;
    }
    let cancelled = false;

    async function load() {
      if (isSupabaseConfigured) {
        const supabase = getSupabaseBrowser();
        const { data } = await supabase!
          .from("outputs")
          .select("title,content,kind,tool,created_at")
          .eq("share_token", token)
          .maybeSingle();
        if (cancelled) return;
        if (data) {
          setOutput(data as SharedOutput);
          setState("ok");
        } else {
          setState("missing");
        }
        return;
      }
      try {
        const raw = localStorage.getItem("orbit.demo.v1");
        const data = raw ? JSON.parse(raw) : null;
        const found = (data?.outputs ?? []).find((o: Output) => o.share_token === token);
        if (cancelled) return;
        if (found) {
          setOutput(found);
          setState("ok");
        } else {
          setState("missing");
        }
      } catch {
        if (!cancelled) setState("missing");
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [params.token]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-line/10">
        <div className="container-x flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center" aria-label="ORBIT home">
            <span className="text-[14px] font-medium tracking-[0.3em]">ORBIT</span>
          </Link>
          <span className="chip">
            <span className="size-2 shrink-0 rounded-full bg-emerald-400" /> Shared output · read only
          </span>
        </div>
      </header>

      <main className="container-x max-w-[760px] py-12">
        {output ? <PageTitle title={output.title} /> : null}
        {state === "loading" ? (
          <div className="flex items-center justify-center py-24 text-muted">
            <Spinner className="h-5 w-5" />
          </div>
        ) : state === "missing" ? (
          <div className="py-24 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full border border-line/15">
              <Link2Off className="h-4.5 w-4.5 text-muted" />
            </span>
            <h1 className="mt-4 text-[18px] font-medium">This link isn&apos;t available</h1>
            <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted">
              The output may have been deleted, or its share link was revoked.
              {!isSupabaseConfigured
                ? " In demo mode, share links only resolve in the browser that created them."
                : ""}
            </p>
          </div>
        ) : output ? (
          <article>
            <p className="text-[10.5px] uppercase tracking-[0.15em] text-faint">
              {toolName(output.tool)} · {formatDate(output.created_at)}
            </p>
            <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.03em]">{output.title}</h1>
            <div className="card mt-7 p-6 sm:p-8">
              {output.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={output.content} alt={output.title} className="mx-auto w-full max-w-[620px] rounded-xl border border-line/10" />
              ) : (
                <MarkdownLite text={output.content} />
              )}
            </div>
            {!isSupabaseConfigured ? (
              <p className="mt-4 text-[11px] text-faint">
                Demo share link — stored locally in the workspace that created it.
              </p>
            ) : null}
          </article>
        ) : null}
      </main>

      <footer className="border-t border-line/10">
        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-6">
          <p className="text-[11.5px] text-faint">Made with ORBIT — create without limits.</p>
          <Link href="/signup" className="flex items-center gap-1.5 text-[12px] text-fg hover:underline">
            Start your workspace <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
