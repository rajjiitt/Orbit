"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

type NavSection = {
  key: string;
  label: string;
  blurb: string;
  rows: { title: string; body: string; meta?: string }[];
};

const SECTIONS: NavSection[] = [
  {
    key: "tools",
    label: "Tools",
    blurb: "Six focused AI surfaces — each one shaped for a single kind of creative work.",
    rows: [
      { title: "Writer & Content", body: "Long-form drafts, landing copy and content plans.", meta: "2 tools" },
      { title: "Slides & Web", body: "Pitch decks, page outlines and structured briefs.", meta: "2 tools" },
      { title: "Image & Video", body: "Visual concepts and shot lists, saved to a project.", meta: "2 tools" },
    ],
  },
  {
    key: "workspace",
    label: "Workspace",
    blurb: "Every output lives in a calm, organised studio instead of a pile of tabs.",
    rows: [
      { title: "Projects & folders", body: "Group, tag, star and archive anything you make." },
      { title: "Autosave history", body: "Every edit kept as you type, scoped to your account." },
      { title: "Search anything", body: "One shortcut away — projects, outputs and tools." },
    ],
  },
  {
    key: "security",
    label: "Security",
    blurb: "Quiet defaults that keep your work private without you thinking about it.",
    rows: [
      { title: "Row-level security", body: "Policies on every table — your data stays yours." },
      { title: "Server-side keys", body: "AI provider keys never reach the browser." },
      { title: "Honest states", body: "Real generations only — nothing faked, ever." },
    ],
  },
];

export default function LandingNav() {
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  function enter(key: string) {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(key);
  }

  function leave() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 120);
  }

  const active = SECTIONS.find((s) => s.key === open) ?? null;

  return (
    <nav className="relative hidden items-center gap-1 text-[13px] text-muted md:flex" aria-label="Site" onMouseLeave={leave}>
      {SECTIONS.map((section) => (
        <a
          key={section.key}
          href={`#${section.key}`}
          onMouseEnter={() => enter(section.key)}
          onFocus={() => enter(section.key)}
          onClick={() => setOpen(null)}
          aria-expanded={open === section.key}
          className="flex items-center gap-1 rounded-full px-3 py-1.5 transition-colors duration-200 hover:text-fg"
        >
          {section.label}
          <ChevronDown
            aria-hidden="true"
            className={
              "h-3 w-3 shrink-0 opacity-50 transition-[transform,opacity] duration-200 " +
              (open === section.key ? "-rotate-180 opacity-80" : "")
            }
          />
        </a>
      ))}

      {active ? (
        <div
          className="absolute left-1/2 top-[calc(100%+16px)] w-[min(520px,calc(100vw-32px))] -translate-x-1/2"
          onMouseEnter={() => enter(active.key)}
        >
          <div
            key={active.key}
            className="menu animate-menu-in p-2.5 text-left"
            style={{ background: "rgb(var(--menu) / 0.94)" }}
          >
            <p className="px-3 pb-2 pt-1.5 text-[11px] text-faint">{active.blurb}</p>
            <div className="space-y-0.5">
              {active.rows.map((row) => (
                <a
                  key={row.title}
                  href={`#${active.key}`}
                  onClick={() => setOpen(null)}
                  className="group flex items-start justify-between gap-4 rounded-[10px] px-3 py-2.5 transition-colors duration-150 hover:bg-line/[0.05]"
                >
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-medium text-fg">{row.title}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">{row.body}</span>
                  </span>
                  {row.meta ? (
                    <span className="mt-0.5 shrink-0 rounded-full border border-line/10 px-2 py-0.5 text-[10px] text-faint">
                      {row.meta}
                    </span>
                  ) : (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 8 8"
                      shapeRendering="geometricPrecision"
                      className="mt-[5px] h-2 w-2 shrink-0 text-line/50 transition-colors duration-200 group-hover:text-accent"
                    >
                      <circle cx="4" cy="4" r="4" fill="currentColor" />
                    </svg>
                  )}
                </a>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </nav>
  );
}
