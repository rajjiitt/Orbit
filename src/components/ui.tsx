"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, CheckCircle2, ChevronDown, Info, Loader2, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <Loader2 className={cn("animate-spin", className)} aria-hidden="true" />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}

/** Status dot drawn as an SVG circle so it stays round at any DPI. */
export function StatusDot({ tone, className }: { tone: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 8 8"
      shapeRendering="geometricPrecision"
      className={cn("h-2 w-2 shrink-0", tone, className)}
    >
      <circle cx="4" cy="4" r="4" fill="currentColor" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Dialog                                                             */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 animate-fade-in bg-black/50 backdrop-blur-[3px]" onClick={onClose} aria-label="Close dialog" tabIndex={-1} />
      <div
        className={cn("relative w-full animate-dialog-in rounded-[18px] border border-line/10 p-6 shadow-lift", width)}
        style={{
          background: "rgb(var(--menu) / var(--menu-alpha))",
          backdropFilter: "blur(28px) saturate(1.7)",
          WebkitBackdropFilter: "blur(28px) saturate(1.7)",
        }}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>
            {description ? <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{description}</p> : null}
          </div>
          <button className="icon-btn h-7 w-7 border-transparent" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
        {footer ? <div className="mt-6 flex justify-end gap-2">{footer}</div> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Menus — liquid glass, keyboard navigable                           */
/* ------------------------------------------------------------------ */

export type MenuAction = {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
};
export type MenuEntry = MenuAction | { type: "separator" } | { type: "label"; label: string };
export type MenuItem = MenuAction;

function isAction(entry: MenuEntry): entry is MenuAction {
  return !("type" in entry);
}

function estimateHeight(entries: MenuEntry[]) {
  return entries.reduce((sum, e) => sum + ("type" in e ? (e.type === "separator" ? 9 : 26) : 34), 10);
}

type Placement = { top: number; left: number; maxHeight: number; origin: string };

function anchorPlacement(rect: DOMRect, align: "left" | "right", width: number, height: number): Placement {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let top = rect.bottom + 6;
  let origin = "top";
  if (top + height > vh - 8 && rect.top - height - 6 > 8) {
    top = rect.top - height - 6;
    origin = "bottom";
  }
  let left = align === "right" ? rect.right - width : rect.left;
  left = Math.min(Math.max(8, left), vw - 8 - width);
  const maxHeight = Math.max(140, vh - top - 12);
  return { top, left, maxHeight, origin: `${origin} ${align === "right" ? "right" : "left"}` };
}

function pointPlacement(x: number, y: number, width: number, height: number): Placement {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let top = y;
  if (top + height > vh - 8) top = Math.max(8, y - height);
  let left = x;
  if (left + width > vw - 8) left = Math.max(8, vw - width - 8);
  return { top, left, maxHeight: Math.max(140, vh - top - 12), origin: "top left" };
}

function MenuPanel({
  entries,
  placement,
  minWidth,
  onClose,
  ignoreRef,
}: {
  entries: MenuEntry[];
  placement: Placement;
  minWidth: number;
  onClose: () => void;
  ignoreRef?: React.RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const enabled = useMemo(
    () => entries.map((e, i) => ({ e, i })).filter(({ e }) => isAction(e) && !e.disabled),
    [entries],
  );

  useEffect(() => {
    ref.current?.focus();
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (ref.current?.contains(t)) return;
      if (ignoreRef?.current?.contains(t)) return;
      closeRef.current();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      }
    }
    function onResize() {
      closeRef.current();
    }
    function onScroll(e: Event) {
      if (ref.current?.contains(e.target as Node)) return;
      closeRef.current();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [ignoreRef]);

  function focusEnabled(pos: number) {
    const target = enabled[Math.min(Math.max(pos, 0), enabled.length - 1)];
    if (!target) return;
    setActive(target.i);
    ref.current?.querySelector<HTMLElement>(`[data-idx="${target.i}"]`)?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const current = enabled.findIndex((x) => x.i === active);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusEnabled(current + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusEnabled(current === -1 ? enabled.length - 1 : current - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusEnabled(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusEnabled(enabled.length - 1);
    } else if (e.key === "Tab") {
      closeRef.current();
    }
  }

  return createPortal(
    <div
      ref={ref}
      role="menu"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="menu fixed z-[95] animate-menu-in overflow-y-auto outline-none"
      style={{
        top: placement.top,
        left: placement.left,
        minWidth,
        maxHeight: placement.maxHeight,
        transformOrigin: placement.origin,
      }}
    >
      {entries.map((entry, i) => {
        if ("type" in entry) {
          if (entry.type === "separator") return <div key={`sep-${i}`} role="separator" className="menu-sep" />;
          return (
            <div key={`label-${i}`} className="menu-label">
              {entry.label}
            </div>
          );
        }
        return (
          <button
            key={entry.label}
            type="button"
            role="menuitem"
            data-idx={i}
            data-active={active === i}
            disabled={entry.disabled}
            className={cn("menu-item", entry.danger && "menu-item-danger")}
            onMouseEnter={() => setActive(i)}
            onClick={() => {
              onClose();
              entry.onClick();
            }}
          >
            {entry.icon ? <span className="grid h-4 w-4 shrink-0 place-items-center text-current opacity-80">{entry.icon}</span> : null}
            <span className="min-w-0 flex-1 truncate">{entry.label}</span>
          </button>
        );
      })}
    </div>,
    document.body,
  );
}

/** The wrapper button uses display:contents, so it has no own box — measure its children instead. */
function contentRect(el: HTMLElement | null): DOMRect | null {
  if (!el) return null;
  const own = el.getBoundingClientRect();
  if (own.width || own.height) return own;
  const rects = Array.from(el.children)
    .map((child) => child.getBoundingClientRect())
    .filter((rect) => rect.width || rect.height);
  if (!rects.length) return null;
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.right));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return new DOMRect(left, top, right - left, bottom - top);
}

export function Menu({
  trigger,
  items,
  align = "right",
  minWidth = 200,
}: {
  trigger: React.ReactNode;
  items: MenuEntry[];
  align?: "left" | "right";
  minWidth?: number;
}) {
  const [placement, setPlacement] = useState<Placement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function openMenu() {
    const rect = contentRect(triggerRef.current);
    if (!rect) return;
    setPlacement(anchorPlacement(rect, align, minWidth, estimateHeight(items)));
  }

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => (placement ? setPlacement(null) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !placement) {
            e.preventDefault();
            openMenu();
          }
        }}
        aria-haspopup="menu"
        aria-expanded={Boolean(placement)}
        className="contents"
      >
        {trigger}
      </button>
      {placement ? (
        <MenuPanel entries={items} placement={placement} minWidth={minWidth} onClose={() => setPlacement(null)} ignoreRef={triggerRef} />
      ) : null}
    </>
  );
}

export function ContextMenuArea({
  items,
  children,
  className,
}: {
  items: MenuEntry[];
  children: React.ReactNode;
  className?: string;
}) {
  const [placement, setPlacement] = useState<Placement | null>(null);

  return (
    <div
      className={className}
      onContextMenu={(e) => {
        e.preventDefault();
        const w = Math.max(210, Math.min(260, window.innerWidth - 16));
        setPlacement(pointPlacement(e.clientX, e.clientY, w, estimateHeight(items)));
      }}
    >
      {children}
      {placement ? <MenuPanel entries={items} placement={placement} minWidth={210} onClose={() => setPlacement(null)} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Select — custom accessible listbox                                 */
/* ------------------------------------------------------------------ */

export type SelectOption = string | { value: string; label: string };

export function Select({
  id,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  disabled,
  className,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const listId = useId();
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(() => setPlacement(null));
  closeRef.current = () => setPlacement(null);

  const normalized = useMemo(
    () => options.map((o) => (typeof o === "string" ? { value: o, label: o } : o)),
    [options],
  );
  const selected = normalized.find((o) => o.value === value);

  function open() {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const index = Math.max(0, normalized.findIndex((o) => o.value === value));
    setActive(index);
    setPlacement(anchorPlacement(rect, "left", Math.max(rect.width, 220), normalized.length * 34 + 12));
  }

  useEffect(() => {
    if (!placement) return;
    listRef.current?.focus();
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (listRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      closeRef.current();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      }
    }
    function onScroll(e: Event) {
      if (listRef.current?.contains(e.target as Node)) return;
      closeRef.current();
    }
    function onResize() {
      closeRef.current();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [placement]);

  function choose(index: number) {
    const option = normalized[index];
    if (!option) return;
    onChange(option.value);
    setPlacement(null);
    triggerRef.current?.focus();
  }

  function onListKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, normalized.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(normalized.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Tab") {
      setPlacement(null);
    }
  }

  return (
    <>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={Boolean(placement)}
        aria-controls={placement ? listId : undefined}
        disabled={disabled}
        onClick={() => (placement ? setPlacement(null) : open())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (placement) setPlacement(null);
            else open();
          }
        }}
        className={cn("input flex items-center justify-between gap-2 text-left disabled:opacity-50", className)}
      >
        <span className={cn("truncate", !selected && "text-faint")}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-faint transition-transform duration-200", placement && "rotate-180")} />
      </button>
      {placement
        ? createPortal(
            <div
              id={listId}
              ref={listRef}
              role="listbox"
              tabIndex={-1}
              aria-activedescendant={`${listId}-opt-${active}`}
              onKeyDown={onListKey}
              className="menu fixed z-[95] animate-menu-in overflow-y-auto outline-none"
              style={{
                top: placement.top,
                left: placement.left,
                minWidth: placement.left > 0 ? Math.max(220, triggerRef.current?.offsetWidth ?? 220) : 220,
                maxHeight: placement.maxHeight,
                transformOrigin: placement.origin,
              }}
            >
              {normalized.map((option, i) => (
                <div
                  key={option.value}
                  id={`${listId}-opt-${i}`}
                  role="option"
                  aria-selected={option.value === value}
                  data-active={active === i}
                  className="menu-item cursor-pointer"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {option.value === value ? <Check className="h-3.5 w-3.5 shrink-0 text-accent" /> : null}
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Tooltip                                                            */
/* ------------------------------------------------------------------ */

export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function reveal() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setShow(true), 350);
  }
  function hide() {
    if (timer.current) clearTimeout(timer.current);
    setShow(false);
  }
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <span className="relative inline-flex" onMouseEnter={reveal} onMouseLeave={hide} onFocus={reveal} onBlur={hide}>
      {children}
      {show ? (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-[96] -translate-x-1/2 animate-fade-in whitespace-nowrap rounded-lg border border-line/10 px-2.5 py-1.5 text-[11px] font-medium text-fg shadow-lift"
          style={{ background: "rgb(var(--menu) / var(--menu-alpha))", backdropFilter: "blur(18px)" }}
        >
          {label}
        </span>
      ) : null}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Tabs — segmented control                                           */
/* ------------------------------------------------------------------ */

export function Tabs({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { id: string; label: string; count?: number }[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("segmented", className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          data-active={value === tab.id}
          onClick={() => onChange(tab.id)}
          className="segmented-item"
        >
          {tab.label}
          {typeof tab.count === "number" ? <span className="text-[11px] text-faint">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Toast                                                              */
/* ------------------------------------------------------------------ */

type Toast = { id: number; message: string; kind: "ok" | "error" | "info" };
const ToastContext = createContext<{ toast: (message: string, kind?: Toast["kind"]) => void }>({ toast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback((message: string, kind: Toast["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const icons = { ok: CheckCircle2, error: XCircle, info: Info };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-20 right-4 z-[100] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2 sm:bottom-5 sm:right-5">
        {toasts.map((t) => {
          const Icon = icons[t.kind];
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex animate-dialog-in items-start gap-2.5 rounded-[13px] border border-line/10 px-3.5 py-3 text-[12.5px] text-fg shadow-lift"
              style={{ background: "rgb(var(--menu) / var(--menu-alpha))", backdropFilter: "blur(20px) saturate(1.6)" }}
              role="status"
            >
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", t.kind === "error" ? "text-red-400" : t.kind === "info" ? "text-muted" : "text-emerald-400")} />
              <span className="leading-snug">{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* ------------------------------------------------------------------ */
/*  Layout primitives                                                  */
/* ------------------------------------------------------------------ */

export function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line/15 px-6 py-14 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-[14px] border border-line/10 text-muted" style={{ background: "rgb(var(--line) / 0.03)" }}>
        {icon}
      </div>
      <h3 className="text-[14px] font-semibold tracking-[-0.01em]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em]">{title}</h1>
        {description ? <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
