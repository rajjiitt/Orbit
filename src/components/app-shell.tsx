"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Clapperboard,
  FolderKanban,
  Globe2,
  History,
  ImageIcon,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  MoreHorizontal,
  PenLine,
  Plus,
  Presentation,
  Search,
  Settings,
  Star,
  UserRound,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { Menu, Spinner, StatusDot, Tooltip } from "@/components/ui";
import { TOOLS } from "@/lib/tools";
import { useWorkspace } from "@/lib/workspace";
import { cn, timeAgo } from "@/lib/utils";

export const TOOL_ICONS = {
  writer: PenLine,
  content: MessageSquareText,
  slides: Presentation,
  website: Globe2,
  video: Clapperboard,
  image: ImageIcon,
} as const;

const NAV = [
  { href: "/app", label: "Overview", icon: LayoutDashboard },
  { href: "/app/projects", label: "Projects", icon: FolderKanban },
  { href: "/app/favorites", label: "Favorites", icon: Star },
  { href: "/app/activity", label: "Activity", icon: History },
];

const MOBILE_NAV = [...NAV, { href: "/app/settings", label: "Settings", icon: Settings }];

function isActive(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, mode, profile, email, activities, projects, outputs, signOut } = useWorkspace();
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => setPendingHref(null), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const accountItems = [
    { label: "Profile settings", icon: <UserRound className="h-3.5 w-3.5" />, onClick: () => (window.location.href = "/app/settings") },
    { label: "Workspace settings", icon: <Settings className="h-3.5 w-3.5" />, onClick: () => (window.location.href = "/app/settings#connection") },
    { type: "separator" as const },
    { label: "Sign out", icon: <LogOut className="h-3.5 w-3.5" />, danger: true, onClick: () => void signOut() },
  ];

  return (
    <div className="min-h-screen">
      {/* Top bar — full width so the rail starts at its bottom edge */}
      <header className="sticky top-0 z-40 border-b border-line/10 bg-bg/75 backdrop-blur-md">
        <div className="relative flex h-14 w-full items-center gap-3 px-4 lg:px-6">
          <Link href="/app" className="flex shrink-0 items-center gap-2" aria-label="ORBIT workspace">
            <span className="text-[12px] font-semibold tracking-[0.24em]">ORBIT</span>
            <span className="rounded-full border border-accent/25 bg-accent/10 px-1.5 py-[2px] text-[8.5px] font-semibold uppercase leading-none tracking-[0.16em] text-accent">
              Free
            </span>
          </Link>

          <button
            onClick={() => setPaletteOpen(true)}
            className="group flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line/10 px-3.5 text-[12.5px] text-faint transition-colors hover:border-line/20 hover:text-muted lg:absolute lg:left-1/2 lg:top-1/2 lg:w-[420px] lg:-translate-x-1/2 lg:-translate-y-1/2"
            style={{ background: "rgb(var(--line) / 0.03)" }}
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1 truncate text-left">Search projects, outputs, tools…</span>
            <kbd className="kbd hidden sm:inline">⌘K</kbd>
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <Notifications />
            <Tooltip label="Toggle theme">
              <ThemeToggle />
            </Tooltip>
            <Menu
              align="right"
              minWidth={216}
              items={accountItems}
              trigger={
                <span className="grid h-9 w-9 place-items-center rounded-full border border-line/15 bg-elevated text-[11px] font-semibold uppercase text-fg">
                  {(profile.name || email || "O").slice(0, 1)}
                </span>
              }
            />
          </div>
        </div>
      </header>

      {/* Sidebar — desktop, starts below the header bar and expands on hover */}
      <aside className="group/sidebar fixed bottom-0 left-0 top-14 z-30 hidden w-[72px] flex-col overflow-hidden border-r border-line/10 bg-sidebar transition-[width,box-shadow] duration-300 ease-out hover:w-[256px] hover:shadow-lift has-[:focus-visible]:w-[256px] lg:flex">
        <nav className="flex-1 space-y-7 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-4">
          <div>
            <p className="mb-2 whitespace-nowrap px-4 text-[10.5px] font-medium uppercase tracking-[0.1em] text-faint opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100">
              Workspace
            </p>
            <div className="space-y-0.5">
              {NAV.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  active={isActive(pathname, item.href) || pendingHref === item.href}
                  onClick={() => setPendingHref(item.href)}
                >
                  <item.icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.7} />
                </NavLink>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2 px-4">
              <p className="whitespace-nowrap text-[10.5px] font-medium uppercase tracking-[0.1em] text-faint opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100">
                Studio
              </p>
              <Link
                href="/app"
                className="shrink-0 text-faint opacity-0 transition-opacity duration-200 hover:text-fg group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100"
                aria-label="All tools"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-0.5">
              {TOOLS.map((tool) => {
                const Icon = TOOL_ICONS[tool.id];
                const href = `/app/tools/${tool.id}`;
                return (
                  <NavLink
                    key={tool.id}
                    href={href}
                    label={tool.name}
                    active={pathname === href || pendingHref === href}
                    onClick={() => setPendingHref(href)}
                  >
                    <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.7} />
                  </NavLink>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="space-y-2 border-t border-line/10 p-3">
          <NavLink
            href="/app/settings"
            label="Settings"
            active={pathname.startsWith("/app/settings") || pendingHref === "/app/settings"}
            onClick={() => setPendingHref("/app/settings")}
          >
            <Settings className="h-[17px] w-[17px] shrink-0" strokeWidth={1.7} />
          </NavLink>

          {mode === "demo" ? (
            <Link
              href="/app/settings#connection"
              className="flex items-center gap-2 overflow-hidden whitespace-nowrap rounded-[10px] border border-line/10 px-3 py-2 text-[11px] text-muted transition-colors hover:text-fg"
            >
              <svg aria-hidden="true" viewBox="0 0 8 8" shapeRendering="geometricPrecision" className="h-2 w-2 shrink-0 text-amber-400">
                <circle cx="4" cy="4" r="4" fill="currentColor" />
              </svg>
              <span className="min-w-0 truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100">
                Demo workspace · local only
              </span>
            </Link>
          ) : null}

          <Menu
            align="left"
            minWidth={232}
            items={accountItems}
            trigger={
              <span className="flex w-full items-center gap-2.5 overflow-hidden rounded-[12px] px-2 py-2 text-left transition-colors hover:bg-line/[0.04]">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line/15 bg-elevated text-[11px] font-semibold uppercase">
                  {(profile.name || email || "O").slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1 opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100">
                  <span className="block truncate text-[12.5px] font-medium">{profile.name || "Creator"}</span>
                  <span className="block truncate text-[11px] text-faint">{email ?? "local session"}</span>
                </span>
                <MoreHorizontal
                  className="h-4 w-4 shrink-0 text-faint opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100"
                  aria-hidden="true"
                />
              </span>
            }
          />
        </div>
      </aside>

      {/* Content */}
      <div className="lg:pl-[72px]">
        {mode === "demo" ? (
          <div className="border-b border-line/10 px-4 py-1.5 text-center text-[11px] text-muted lg:px-10" style={{ background: "rgb(var(--line) / 0.02)" }}>
            Demo workspace · everything is stored in this browser.{" "}
            <Link href="/app/settings#connection" className="text-fg underline-offset-4 hover:underline">
              Connect Supabase
            </Link>{" "}
            for accounts and sync.
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-[1200px] px-4 pb-28 pt-6 lg:px-10 lg:pb-12 lg:pt-9">
          {ready ? (
            children
          ) : (
            <div className="flex h-[50vh] items-center justify-center">
              <div className="flex items-center gap-3 text-[13px] text-muted">
                <Spinner />
                Loading workspace
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line/10 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" style={{ background: "rgb(var(--surface) / 0.94)" }} aria-label="Primary">
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const active = isActive(pathname, item.href) || pendingHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setPendingHref(item.href)}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors",
                  active ? "text-accent" : "text-faint hover:text-muted",
                )}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className="h-[19px] w-[19px]" strokeWidth={active ? 2 : 1.7} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {paletteOpen ? <CommandPalette onClose={() => setPaletteOpen(false)} projects={projects} outputs={outputs} /> : null}
    </div>
  );
}

function NavLink({
  href,
  label,
  active,
  children,
  className,
  onClick,
}: {
  href: string;
  label: string;
  active: boolean;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn("nav-item", active && "nav-item-active", className)}
      aria-current={active ? "page" : undefined}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-accent transition-opacity duration-200",
          active ? "opacity-100" : "opacity-0",
        )}
      />
      {children}
      <span className="min-w-0 truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-has-[:focus-visible]/sidebar:opacity-100">
        {label}
      </span>
    </Link>
  );
}

function Notifications() {
  const { activities } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [readAt, setReadAt] = useState<string>("0");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setReadAt(localStorage.getItem("orbit.notif.read") ?? "0");
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = activities.filter((a) => a.created_at > readAt).length;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      const now = new Date().toISOString();
      try {
        localStorage.setItem("orbit.notif.read", now);
      } catch {}
      setReadAt(now);
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button onClick={toggle} className="icon-btn" aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`} aria-expanded={open}>
        <Bell className="h-[15px] w-[15px]" />
        {unread > 0 ? (
          <svg aria-hidden="true" viewBox="0 0 8 8" shapeRendering="geometricPrecision" className="absolute right-2 top-2 h-1.5 w-1.5 text-accent">
            <circle cx="4" cy="4" r="4" fill="currentColor" />
          </svg>
        ) : null}
      </button>
      {open ? (
        <div
          className="fixed inset-x-3 top-[62px] z-50 animate-menu-in rounded-[14px] border border-line/10 p-1.5 shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[min(340px,calc(100vw-24px))]"
          style={{ background: "rgb(var(--menu) / var(--menu-alpha))", backdropFilter: "blur(24px) saturate(1.8)" }}
        >
          <div className="flex items-center justify-between px-2.5 py-2">
            <p className="text-[12px] font-semibold">Notifications</p>
            {unread > 0 ? <span className="chip h-5 text-[10px]">{unread} new</span> : <span className="text-[11px] text-faint">Up to date</span>}
          </div>
          {activities.length === 0 ? (
            <p className="px-2.5 py-6 text-center text-[12px] text-faint">Nothing yet — your activity will appear here.</p>
          ) : (
            <div className="max-h-[300px] overflow-y-auto">
              {activities.slice(0, 8).map((a) => (
                <div key={a.id} className="flex items-start gap-2.5 rounded-[9px] px-2.5 py-2 transition-colors hover:bg-line/[0.04]">
                  <StatusDot tone="text-accent/70" className="mt-[7px] h-1.5 w-1.5" />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] text-fg">{a.label}</p>
                    <p className="mt-0.5 text-[10.5px] text-faint">{timeAgo(a.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

type PaletteItem = { id: string; label: string; hint: string; href: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> };

function CommandPalette({
  onClose,
  projects,
  outputs,
}: {
  onClose: () => void;
  projects: { id: string; name: string }[];
  outputs: { id: string; title: string; tool: string; project_id: string | null }[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const items: PaletteItem[] = [
    { id: "new-project", label: "Create a new project", hint: "Projects", href: "/app/projects?new=1", icon: Plus },
    ...TOOLS.map((t) => ({ id: `tool-${t.id}`, label: `Open ${t.name}`, hint: t.tagline, href: `/app/tools/${t.id}`, icon: TOOL_ICONS[t.id] })),
    ...NAV.map((n) => ({ id: `nav-${n.href}`, label: `Go to ${n.label}`, hint: "Navigate", href: n.href, icon: n.icon })),
    ...projects.map((p) => ({ id: `p-${p.id}`, label: p.name, hint: "Project", href: `/app/projects/${p.id}`, icon: FolderKanban })),
    ...outputs.slice(0, 40).map((o) => ({ id: `o-${o.id}`, label: o.title, hint: `Output · ${o.tool}`, href: `/app/outputs/${o.id}`, icon: MessageSquareText })),
  ];

  const filtered = (q.trim() ? items.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(q.trim().toLowerCase())) : items).slice(0, 12);

  function go(item: PaletteItem) {
    onClose();
    router.push(item.href);
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-black/45 p-4 pt-[14vh] backdrop-blur-[3px] animate-fade-in" role="dialog" aria-modal="true" aria-label="Search">
      <button className="absolute inset-0" onClick={onClose} aria-label="Close search" tabIndex={-1} />
      <div
        className="relative w-full max-w-[580px] animate-dialog-in overflow-hidden rounded-[16px] border border-line/10 shadow-lift"
        style={{ background: "rgb(var(--menu) / var(--menu-alpha))", backdropFilter: "blur(28px) saturate(1.8)" }}
      >
        <div className="flex items-center gap-3 border-b border-line/10 px-4">
          <Search className="h-4 w-4 text-faint" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(i + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && filtered[index]) {
                go(filtered[index]);
              }
            }}
            placeholder="Search projects, outputs, tools…"
            className="h-[52px] flex-1 bg-transparent text-[14px] outline-none placeholder:text-faint"
            aria-label="Search query"
          />
          <kbd className="kbd">esc</kbd>
        </div>
        <div className="max-h-[46vh] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-[12.5px] text-faint">No matches for “{q}”.</p>
          ) : (
            filtered.map((item, i) => (
              <button
                key={item.id}
                onMouseEnter={() => setIndex(i)}
                onClick={() => go(item)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left outline-none transition-colors duration-150",
                  i === index ? "bg-line/[0.07]" : "hover:bg-line/[0.04]",
                )}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border border-line/10 bg-bg/40">
                  <item.icon className="h-3.5 w-3.5" strokeWidth={1.7} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{item.label}</span>
                  <span className="block truncate text-[11px] text-faint">{item.hint}</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-faint" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
