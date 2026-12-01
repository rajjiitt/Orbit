import { DemoEntry } from "@/components/DemoEntry";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ForgotForm } from "./forgot-form";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  if (!isSupabaseConfigured) {
    return (
      <DemoEntry
        title="Reset your password"
        subtitle="Password resets need email delivery from a connected Supabase project."
      />
    );
  }
  return <ForgotForm />;
}
