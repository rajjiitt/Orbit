import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const keylessImages =
    (process.env.AI_IMAGE_PROVIDER ?? "").toLowerCase() === "cloudflare" &&
    Boolean(process.env.CF_ACCOUNT_ID && process.env.CF_AI_TOKEN);
  return NextResponse.json({
    text: {
      configured: Boolean(process.env.AI_API_KEY),
      model: process.env.AI_CHAT_MODEL ?? "gpt-4o-mini",
    },
    image: {
      configured: Boolean(process.env.AI_API_KEY) || keylessImages,
      model: process.env.AI_IMAGE_MODEL ?? (keylessImages ? "flux-1-schnell" : "gpt-image-1"),
    },
  });
}
