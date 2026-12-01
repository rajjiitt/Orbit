import { DemoEntry } from "@/components/DemoEntry";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ResetForm } from "./reset-form";

export const metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  if (!isSupabaseConfigured) {
    return (
      <DemoEntry
        title="Choose a new password"
        subtitle="Password resets need a connected Supabase project."
      />
    );
  }
  return <ResetForm />;
}
