export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative w-full max-w-[408px] animate-fade-up">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -top-14 h-48 blur-2xl"
        style={{
          background:
            "radial-gradient(50% 60% at 50% 42%, rgb(10 132 255 / 0.16), transparent 72%), radial-gradient(34% 42% at 74% 30%, rgb(139 92 246 / 0.1), transparent 74%)",
        }}
      />
      <div
        className="relative rounded-[22px] p-7 shadow-lift sm:p-8"
        style={{
          background: "rgb(var(--menu) / var(--menu-alpha))",
          border: "1px solid rgb(var(--menu-border) / var(--menu-border-alpha))",
          backdropFilter: "blur(24px) saturate(1.15)",
          WebkitBackdropFilter: "blur(24px) saturate(1.15)",
        }}
      >
        <div className="mb-7 text-center">
          <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">{title}</h1>
          <p className="mx-auto mt-2 max-w-[300px] text-[12.5px] leading-relaxed text-muted">{subtitle}</p>
        </div>
        {children}
      </div>
      {footer ? <div className="mt-5 text-center text-[12.5px] text-muted">{footer}</div> : null}
    </div>
  );
}

export function FieldError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-3 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-300">
      {message}
    </p>
  );
}
