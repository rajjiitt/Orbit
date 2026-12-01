import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui";
import { WorkspaceProvider } from "@/lib/workspace";

export const metadata: Metadata = { title: "Welcome" };

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <ToastProvider>{children}</ToastProvider>
    </WorkspaceProvider>
  );
}
