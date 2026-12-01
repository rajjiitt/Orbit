import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shared output",
  description: "A read-only page shared from ORBIT.",
};

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
