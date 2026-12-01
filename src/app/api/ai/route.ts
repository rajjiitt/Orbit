import { NextResponse } from "next/server";
import { z } from "zod";
import { ASPECT_SIZES, getTool } from "@/lib/tools";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

const bodySchema = z.object({
  tool: z.enum(["writer", "image", "slides", "website", "video", "content"]),
  values: z.record(z.string()).default({}),
});

const SETUP = [
  "Add AI_API_KEY to .env.local (server-only, never NEXT_PUBLIC_)",
  "Optionally set AI_BASE_URL for any OpenAI-compatible provider",
  "Restart the dev server",
];

export async function POST(request: Request) {
  if (isSupabaseConfigured) {
    const supabase = await getSupabaseServer();
    const {
      data: { user },
    } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
    if (!user) return NextResponse.json({ error: "unauthorized", message: "Please sign in again." }, { status: 401 });
  }

  let parsed;
  try {
    parsed = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "invalid_request", message: "That request was malformed." }, { status: 400 });
  }

  const tool = getTool(parsed.tool);
  if (!tool) return NextResponse.json({ error: "unknown_tool", message: "Unknown tool." }, { status: 404 });

  const required = tool.fields.filter((f) => f.type !== "select");
  for (const field of required) {
    if (!parsed.values[field.name]?.trim()) {
      return NextResponse.json({ error: "missing_input", message: `Add a ${field.label.toLowerCase()} before running ${tool.name}.` }, { status: 422 });
    }
  }

  const imageProvider = (process.env.AI_IMAGE_PROVIDER ?? "").toLowerCase();
  const freeImages =
    tool.kind === "image" &&
    imageProvider === "cloudflare" &&
    Boolean(process.env.CF_ACCOUNT_ID && process.env.CF_AI_TOKEN);

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey && !freeImages) {
    return NextResponse.json(
      {
        error: "not_configured",
        message: `${tool.name} isn't connected to an AI provider yet. ORBIT never fakes a generation.`,
        steps: SETUP,
      },
      { status: 501 },
    );
  }

  const base = (process.env.AI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, "");
  const prompt = tool.buildPrompt(parsed.values);

  try {
    if (tool.kind === "image" && freeImages) {
      const model = process.env.AI_IMAGE_MODEL ?? "@cf/black-forest-labs/flux-1-schnell";
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/ai/run/${model}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.CF_AI_TOKEN}`,
          },
          body: JSON.stringify({ prompt, steps: 4 }),
          signal: AbortSignal.timeout(120_000),
        },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        return NextResponse.json(
          {
            error: "provider_error",
            message: json?.errors?.[0]?.message ?? `The image provider rejected the request (${res.status}).`,
          },
          { status: 502 },
        );
      }
      const b64 = json?.result?.image;
      if (!b64) {
        return NextResponse.json({ error: "empty_response", message: "The provider returned no image." }, { status: 502 });
      }
      const mime = String(b64).startsWith("/9j/") ? "image/jpeg" : "image/png";
      return NextResponse.json({
        kind: "image",
        content: `data:${mime};base64,${b64}`,
        title: prompt.slice(0, 60),
      });
    }

    if (tool.kind === "image") {
      const model = process.env.AI_IMAGE_MODEL ?? "gpt-image-1";
      const res = await fetch(`${base}/images/generations`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          prompt,
          n: 1,
          size: ASPECT_SIZES[parsed.values.aspect] ?? "1024x1024",
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        return NextResponse.json(
          { error: "provider_error", message: json?.error?.message ?? `The provider rejected the request (${res.status}).` },
          { status: 502 },
        );
      }
      const item = json?.data?.[0];
      const content = item?.b64_json ? `data:image/png;base64,${item.b64_json}` : item?.url;
      if (!content) {
        return NextResponse.json({ error: "empty_response", message: "The provider returned no image." }, { status: 502 });
      }
      return NextResponse.json({ kind: "image", content, title: prompt.slice(0, 60) });
    }

    const model = process.env.AI_CHAT_MODEL ?? "gpt-4o-mini";
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: 1500,
        messages: [
          { role: "system", content: tool.system },
          { role: "user", content: prompt },
        ],
      }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return NextResponse.json(
        { error: "provider_error", message: json?.error?.message ?? `The provider rejected the request (${res.status}).` },
        { status: 502 },
      );
    }
    const content = json?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return NextResponse.json({ error: "empty_response", message: "The provider returned an empty result." }, { status: 502 });
    }
    return NextResponse.json({ kind: "text", content, title: prompt.slice(0, 60) });
  } catch {
    return NextResponse.json(
      { error: "network_error", message: "Couldn't reach the AI provider. Check your connection or provider URL, then retry." },
      { status: 502 },
    );
  }
}
