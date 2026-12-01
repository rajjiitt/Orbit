import Link from "next/link";
import { ArrowRight, Database, KeyRound } from "lucide-react";
import { SETUP_STEPS } from "@/lib/supabase/config";

export function DemoEntry({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="w-full max-w-[420px] animate-fade-up">
      <div className="mb-8">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em]">{title}</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{subtitle}</p>
      </div>

      <div className="card p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-bg/60">
            <Database className="h-4 w-4 text-muted" strokeWidth={1.6} />
          </span>
          <div>
            <p className="text-[13.5px] font-medium">Demo workspace</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Supabase isn&apos;t connected yet, so accounts and cloud sync are
              unavailable. The workspace runs locally in this browser with real
              project, output and activity behaviour.
            </p>
          </div>
        </div>

        <Link href="/app" className="btn btn-solid mt-5 w-full">
          Enter demo workspace
          <ArrowRight className="h-4 w-4" />
        </Link>

        <div className="mt-5 border-t border-line/10 pt-4">
          <p className="flex items-center gap-2 text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
            <KeyRound className="h-3.5 w-3.5" />
            To enable accounts
          </p>
          <ol className="mt-3 space-y-1.5 text-[12px] leading-relaxed text-muted">
            {SETUP_STEPS.map((step, i) => (
              <li key={step} className="flex gap-2">
                <span className="text-faint">{i + 1}.</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
