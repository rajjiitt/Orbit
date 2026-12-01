import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseServer } from "@/lib/supabase/server";
import { SUPABASE_URL } from "@/lib/supabase/config";

export async function POST() {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ code: "not_configured", error: "Supabase is not configured." }, { status: 501 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ code: "unauthorized", error: "Sign in first." }, { status: 401 });
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    return NextResponse.json(
      {
        code: "not_configured",
        error: "Account deletion requires SUPABASE_SERVICE_ROLE_KEY on the server.",
      },
      { status: 501 },
    );
  }

  const admin = createClient(SUPABASE_URL, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return NextResponse.json({ code: "provider_error", error: error.message }, { status: 502 });
  }

  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
