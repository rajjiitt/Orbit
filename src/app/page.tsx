import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Clapperboard,
  Cloud,
  FolderKanban,
  Globe2,
  ImageIcon,
  KeyRound,
  Layers,
  MessageSquareText,
  PenLine,
  Presentation,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import LandingNav from "@/components/landing-nav";
import ThemeToggle from "@/components/ThemeToggle";
import { TOOLS } from "@/lib/tools";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const ICONS = {
  writer: PenLine,
  content: MessageSquareText,
  slides: Presentation,
  website: Globe2,
  video: Clapperboard,
  image: ImageIcon,
} as const;

const FEATURES = [
  {
    icon: Layers,
    title: "One workspace, every tool",
    body: "Writing, imagery, decks, sites and video concepts live side by side — no tab-hopping, no lost drafts.",
  },
  {
    icon: FolderKanban,
    title: "Projects that stay organised",
    body: "Group outputs into projects, sort with folders and tags, star what matters, archive what doesn't.",
  },
  {
    icon: Cloud,
    title: "Autosave and cloud sync",
    body: "Every edit is kept as you type. Your work is scoped to your account and available wherever you sign in.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    body: "Row-level security on every table. Your projects, drafts and history are visible only to you.",
  },
];

const SECURITY = [
  {
    icon: ShieldCheck,
    title: "Row-level security",
    body: "Policies on every table mean a signed-in account can only ever read and write its own rows.",
  },
  {
    icon: KeyRound,
    title: "Keys stay server-side",
    body: "AI provider credentials live on the server. The browser never sees them, not even in requests.",
  },
  {
    icon: Sparkles,
    title: "Honest states",
    body: "Generations are real or they clearly fail. No placeholder output pretending to be AI work.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-line/10 bg-bg/70 backdrop-blur-md">
        <div className="container-x flex h-14 items-center justify-between gap-4">
          <Link href="/" className="group flex items-center gap-2.5" aria-label="ORBIT home">
            <span className="text-[13.5px] font-semibold tracking-[0.3em]">ORBIT</span>
            <span className="rounded-full border border-accent/25 bg-accent/10 px-2 py-[3px] text-[9px] font-semibold uppercase leading-none tracking-[0.16em] text-accent transition-colors duration-200 group-hover:border-accent/45">
              Free
            </span>
          </Link>
          <LandingNav />
          <div className="flex shrink-0 items-center gap-2">
            <span className="max-[359px]:hidden">
              <ThemeToggle />
            </span>
            <Link href="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">
              Sign in
            </Link>
            <Link href="/signup" className="btn btn-solid btn-sm whitespace-nowrap">
              Start creating
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[720px] opacity-[0.85]"
            style={{
              background:
                "radial-gradient(44% 40% at 12% 0%, rgb(10 132 255 / 0.16), transparent 66%), radial-gradient(40% 34% at 88% 2%, rgb(139 92 246 / 0.13), transparent 64%), radial-gradient(32% 26% at 50% 30%, rgb(45 212 191 / 0.06), transparent 72%)",
            }}
          />
          <div className="container-x relative pb-20 pt-20 text-center lg:pt-28">
            <p className="reveal chip mx-auto" style={{ animationDelay: "40ms" }}>
              Free text and image generation included
            </p>
            <h1
              className="reveal mx-auto mt-6 max-w-[820px] text-[clamp(2.6rem,7vw,4.6rem)] font-semibold leading-[1.02] tracking-[-0.045em]"
              style={{ animationDelay: "80ms" }}
            >
              Create without{" "}
              <span className="bg-gradient-to-r from-accent via-fg to-muted bg-clip-text text-transparent">
                limits.
              </span>
            </h1>
            <p
              className="reveal mx-auto mt-6 max-w-[560px] text-[15px] leading-relaxed text-muted"
              style={{ animationDelay: "140ms" }}
            >
              ORBIT is a studio in a single surface. Draft, design and ship creative work with focused
              AI tools — then keep every piece of it organised in one calm workspace.
            </p>
            <div className="reveal mt-9 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "200ms" }}>
              <Link href="/signup" className="btn btn-solid group h-10 px-5 transition-[background-color,transform] hover:-translate-y-0.5">
                Create your workspace
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <a href="#tools" className="btn btn-ghost h-10 px-4 transition-[border-color,transform] hover:-translate-y-0.5 hover:border-line/20">
                Explore the tools
              </a>
            </div>
            {!isSupabaseConfigured && (
              <p className="reveal mx-auto mt-5 max-w-md text-[11.5px] leading-relaxed text-faint" style={{ animationDelay: "260ms" }}>
                Demo workspace is active — everything works locally in this browser until you connect Supabase.
              </p>
            )}

            <div className="reveal relative mx-auto mt-16 w-full max-w-[920px] text-left" style={{ animationDelay: "320ms" }}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 -bottom-10 top-16 rounded-[32px] opacity-70 blur-3xl"
                style={{
                  background:
                    "radial-gradient(50% 60% at 30% 60%, rgb(10 132 255 / 0.16), transparent 70%), radial-gradient(40% 50% at 74% 40%, rgb(139 92 246 / 0.12), transparent 72%)",
                }}
              />
              <HeroPreview />
            </div>
          </div>
        </section>

        {/* Tools */}
        <section id="tools" className="border-t border-line/10 scroll-mt-14">
          <div className="container-x py-20">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="chip mb-4">The toolkit</p>
                <h2 className="text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold tracking-[-0.03em]">
                  Six tools. Zero friction.
                </h2>
              </div>
              <p className="max-w-xs text-[13px] leading-relaxed text-muted">
                Each tool has a purpose-built surface: structured inputs, sensible defaults, and output you
                can save, export or attach to a project.
              </p>
            </div>

            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line/10 bg-line/10 sm:grid-cols-2 lg:grid-cols-3">
              {TOOLS.map((tool) => {
                const Icon = ICONS[tool.id];
                return (
                  <Link
                    key={tool.id}
                    href={`/app/tools/${tool.id}`}
                    className="group relative bg-surface p-7 transition-colors duration-200 hover:bg-elevated"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      style={{
                        background:
                          "radial-gradient(70% 60% at 20% 0%, rgb(var(--accent) / 0.06), transparent 70%)",
                      }}
                    />
                    <div className="relative flex items-start justify-between">
                      <span className="grid h-10 w-10 place-items-center rounded-[11px] border border-line/10 bg-line/[0.03] text-muted transition-[color,border-color,background-color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:border-accent/25 group-hover:bg-accent/10 group-hover:text-accent">
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-faint transition-[color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
                    </div>
                    <h3 className="relative mt-6 text-[15px] font-semibold tracking-[-0.01em]">{tool.name}</h3>
                    <p className="relative mt-1.5 text-[13px] leading-relaxed text-muted">{tool.tagline}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workspace */}
        <section id="workspace" className="border-t border-line/10 scroll-mt-14">
          <div className="container-x grid gap-14 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="chip mb-4">Workspace</p>
              <h2 className="text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold leading-[1.12] tracking-[-0.03em]">
                Everything your ideas need to become work.
              </h2>
              <p className="mt-5 max-w-md text-[13.5px] leading-relaxed text-muted">
                ORBIT treats creative output as first-class material. Every result can be named, tagged,
                starred and filed — so the studio grows with you instead of turning into a dump of drafts.
              </p>
              <Link href="/signup" className="btn btn-ghost mt-8 transition-transform hover:-translate-y-0.5">
                Open a demo workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="card group p-6 transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-line/20 hover:shadow-soft"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-[10px] border border-line/10 bg-line/[0.03] text-muted transition-[color,border-color,background-color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:border-accent/25 group-hover:bg-accent/10 group-hover:text-accent">
                    <feature.icon className="h-[17px] w-[17px]" strokeWidth={1.6} />
                  </span>
                  <h3 className="mt-5 text-[14.5px] font-semibold tracking-[-0.01em]">{feature.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="border-t border-line/10 scroll-mt-14">
          <div className="container-x py-20">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="chip mb-4">Security</p>
                <h2 className="text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold tracking-[-0.03em]">
                  Built to be trusted.
                </h2>
              </div>
              <p className="max-w-xs text-[13px] leading-relaxed text-muted">
                Auth, data and storage run on Supabase with row-level policies — and AI keys never leave the
                server.
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {SECURITY.map((item) => (
                <div
                  key={item.title}
                  className="card group relative overflow-hidden p-6 transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-line/20 hover:shadow-lift"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    style={{
                      background:
                        "radial-gradient(80% 60% at 16% 0%, rgb(var(--accent) / 0.09), transparent 70%)",
                    }}
                  />
                  <span className="relative grid h-10 w-10 place-items-center rounded-[11px] border border-line/10 bg-line/[0.03] text-muted transition-[color,border-color,background-color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:border-accent/25 group-hover:bg-accent/10 group-hover:text-accent">
                    <item.icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                  </span>
                  <h3 className="relative mt-6 text-[14.5px] font-semibold tracking-[-0.01em]">{item.title}</h3>
                  <p className="relative mt-1.5 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative border-t border-line/10 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[380px] opacity-70"
            style={{
              background:
                "radial-gradient(46% 60% at 50% 100%, rgb(10 132 255 / 0.14), transparent 70%), radial-gradient(30% 40% at 24% 100%, rgb(139 92 246 / 0.1), transparent 70%), radial-gradient(26% 36% at 78% 100%, rgb(45 212 191 / 0.08), transparent 72%)",
            }}
          />
          <div className="container-x relative py-24 text-center">
            <div
              aria-hidden="true"
              className="mx-auto h-14 w-14 rounded-full transition-[transform,box-shadow] duration-500 hover:scale-110"
              style={{
                background:
                  "radial-gradient(circle at 32% 28%, #7cc0ff 0%, #0a84ff 46%, #0a3f7d 100%)",
                boxShadow: "0 0 64px -10px rgb(10 132 255 / 0.55), inset 0 1px 1px rgb(255 255 255 / 0.35)",
              }}
            />
            <h2 className="mx-auto mt-8 max-w-lg text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold leading-[1.12] tracking-[-0.03em]">
              Your next idea deserves a real workspace.
            </h2>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/signup" className="btn btn-solid h-10 px-5 transition-transform hover:-translate-y-0.5">
                Start creating
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login" className="btn btn-ghost h-10 px-4 transition-transform hover:-translate-y-0.5">
                I already have an account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/10">
        <div className="container-x flex flex-col items-start justify-between gap-4 py-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-[11.5px] text-faint">
            <span className="font-medium tracking-[0.26em] text-muted">ORBIT</span>
            <span className="ml-2">Create without limits.</span>
          </div>
          <p className="text-[11.5px] text-faint">© {new Date().getFullYear()} ORBIT</p>
        </div>
      </footer>
    </div>
  );
}

function HeroPreview() {
  return (
    <div className="glass group relative rounded-[24px] p-2 shadow-lift transition-[transform,border-color,box-shadow] duration-500 hover:-translate-y-1">
      <div
        className="overflow-hidden rounded-[18px] border border-line/10"
        style={{ background: "rgb(var(--bg) / 0.72)" }}
      >
        <div className="flex items-center gap-3 border-b border-line/10 px-4 py-3">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2 shrink-0 rounded-full bg-line/25" />
            <span className="size-2 shrink-0 rounded-full bg-line/25" />
            <span className="size-2 shrink-0 rounded-full bg-line/25" />
          </span>
          <span className="whitespace-nowrap text-[11px] font-medium tracking-[0.18em] text-faint">ORBIT — STUDIO</span>
          <span className="ml-auto flex shrink-0 items-center gap-1.5 text-[10.5px] text-faint">
            <svg aria-hidden="true" viewBox="0 0 8 8" shapeRendering="geometricPrecision" className="h-1.5 w-1.5 text-emerald-400">
              <circle cx="4" cy="4" r="4" fill="currentColor" />
            </svg>
            Autosaved
          </span>
        </div>
        <div className="grid gap-3 p-3 sm:grid-cols-[1.08fr_0.92fr] sm:p-4">
          <div className="rounded-[14px] border border-line/10 p-4" style={{ background: "rgb(var(--surface) / 0.6)" }}>
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-faint">Prompt</p>
            <p className="mt-2 text-[13px] leading-relaxed text-fg">
              Write a launch email for a minimalist running brand — warm, confident, no clichés.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-2.5 text-[10.5px] font-medium text-accent">
                <PenLine className="h-3 w-3" /> Writer
              </span>
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-line/10 px-2.5 text-[10.5px] text-faint">
                <ImageIcon className="h-3 w-3" /> Image
              </span>
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-line/10 px-2.5 text-[10.5px] text-faint">
                <Presentation className="h-3 w-3" /> Slides
              </span>
              <span className="ml-auto grid h-7 w-7 place-items-center rounded-full text-accent-fg" style={{ background: "rgb(var(--accent))" }}>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-[14px] border border-line/10 px-4 py-3.5" style={{ background: "rgb(var(--surface) / 0.6)" }}>
              <div className="flex items-center justify-between">
                <p className="text-[11.5px] font-semibold">Launch email · v2</p>
                <span className="text-[10px] text-faint">Writer</span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                “Run light. The new season is quieter than the last — fewer seams, softer landings, and room
                to think.”
              </p>
              <div className="mt-2.5 flex gap-1.5">
                <span className="h-4 w-10 rounded-full border border-line/10 bg-line/[0.04]" />
                <span className="h-4 w-14 rounded-full border border-line/10 bg-line/[0.04]" />
              </div>
            </div>
            <div
              className="relative overflow-hidden rounded-[14px] border border-line/10 p-3.5"
              style={{
                background:
                  "radial-gradient(120% 120% at 20% 0%, rgb(10 132 255 / 0.22), transparent 60%), radial-gradient(90% 90% at 90% 100%, rgb(139 92 246 / 0.18), transparent 60%)",
              }}
            >
              <p className="text-[11px] font-medium text-fg">Hero visual</p>
              <p className="mt-0.5 text-[10px] text-muted">Image · 16:9 · saved to Launch kit</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
