import type { Metadata } from "next";
import { WorkspaceProvider } from "@/lib/workspace";
import { ToastProvider } from "@/components/ui";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: { default: "Overview", template: "%s | ORBIT" },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <ToastProvider>
        <AppShell>{children}</AppShell>
      </ToastProvider>
    </WorkspaceProvider>
  );
}
