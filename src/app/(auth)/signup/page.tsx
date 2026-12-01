import { DemoEntry } from "@/components/DemoEntry";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Create account" };

export default function SignupPage() {
  if (!isSupabaseConfigured) {
    return (
      <DemoEntry
        title="Create your workspace"
        subtitle="A studio for every idea: projects, AI tools and outputs in one place."
      />
    );
  }

  return <SignupForm />;
}
