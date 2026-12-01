import { Suspense } from "react";
import { DemoEntry } from "@/components/DemoEntry";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  if (!isSupabaseConfigured) {
    return (
      <DemoEntry
        title="Welcome back"
        subtitle="Sign in to pick up where you left off. Your projects, outputs and activity are waiting."
      />
    );
  }

  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
