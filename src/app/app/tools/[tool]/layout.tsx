import type { Metadata } from "next";
import { TOOLS } from "@/lib/tools";

export async function generateMetadata({ params }: { params: Promise<{ tool: string }> }): Promise<Metadata> {
  const { tool } = await params;
  const match = TOOLS.find((entry) => entry.id === tool);
  return { title: match ? match.name : "Studio" };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
