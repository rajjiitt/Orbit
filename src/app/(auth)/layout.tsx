import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(52% 44% at 22% -6%, rgb(10 132 255 / 0.16), transparent 66%), radial-gradient(44% 38% at 82% 8%, rgb(139 92 246 / 0.12), transparent 64%), radial-gradient(40% 34% at 50% 110%, rgb(45 212 191 / 0.08), transparent 68%)",
        }}
      />
      <div aria-hidden="true" className="grid-lines pointer-events-none absolute inset-0 opacity-40" />

      <header className="relative z-10 flex items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2.5" aria-label="ORBIT home">
          <span className="text-[13px] font-semibold tracking-[0.3em]">ORBIT</span>
          <span className="rounded-full border border-accent/25 bg-accent/10 px-1.5 py-[2px] text-[8.5px] font-semibold uppercase leading-none tracking-[0.16em] text-accent">
            Free
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/" className="hidden items-center gap-1 text-xs text-faint transition hover:text-fg sm:flex">
            Back to site <ArrowUpRight className="h-3 w-3" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-16 pt-4">{children}</main>

      <footer className="relative z-10 pb-6 text-center text-[10px] uppercase tracking-[0.24em] text-faint">
        © {new Date().getFullYear()} ORBIT
      </footer>
    </div>
  );
}
