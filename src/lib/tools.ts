export type ToolId = "writer" | "image" | "slides" | "website" | "video" | "content";

export type Field = {
  name: string;
  label: string;
  type: "text" | "textarea" | "select";
  placeholder?: string;
  options?: string[];
  hint?: string;
};

export type ToolDef = {
  id: ToolId;
  name: string;
  tagline: string;
  description: string;
  kind: "text" | "image";
  fields: Field[];
  cta: string;
  system: string;
  buildPrompt: (values: Record<string, string>) => string;
};

export const TOOLS: ToolDef[] = [
  {
    id: "writer",
    name: "Writer",
    tagline: "Long-form, sharpened",
    description: "Turn a topic into a considered draft with a clear voice, structure and rhythm.",
    kind: "text",
    cta: "Draft with Writer",
    system:
      "You are ORBIT Writer, a senior editorial writer. Write clean, confident prose with a strong opening, concrete detail and a deliberate ending. Use headings only when they help. Never invent statistics or quotes. Return plain markdown.",
    fields: [
      { name: "topic", label: "Topic or brief", type: "textarea", placeholder: "e.g. Why small studios outperform big agencies on taste" },
      { name: "audience", label: "Audience", type: "select", options: ["Founders", "Designers", "Students", "Teams", "General readers"] },
      { name: "tone", label: "Tone", type: "select", options: ["Minimal", "Bold", "Friendly", "Technical"] },
      { name: "length", label: "Length", type: "select", options: ["Short (250 words)", "Medium (600 words)", "Long (1100 words)"] },
    ],
    buildPrompt: (v) =>
      `Write a ${v.length ?? "Medium (600 words)"} article about: ${v.topic}\nAudience: ${v.audience}\nTone: ${v.tone}.\nInclude a compelling title on the first line.`,
  },
  {
    id: "content",
    name: "Content",
    tagline: "Social-ready posts",
    description: "Shape one idea into platform-native posts — hooks, body and closing line included.",
    kind: "text",
    cta: "Create content",
    system:
      "You are ORBIT Content, a social strategist. Write posts that sound human and specific. No hashtags unless asked, no emoji spam, no engagement-bait. Return plain markdown with one section per variant, separated by '---'.",
    fields: [
      { name: "platform", label: "Platform", type: "select", options: ["X / Twitter", "LinkedIn", "Instagram", "Newsletter"] },
      { name: "topic", label: "Idea", type: "textarea", placeholder: "e.g. Launching a product with almost no budget" },
      { name: "goal", label: "Goal", type: "select", options: ["Build an audience", "Announce something", "Teach a lesson", "Start a conversation"] },
    ],
    buildPrompt: (v) =>
      `Create 3 distinct ${v.platform} posts about: ${v.topic}\nGoal: ${v.goal}.\nEach post needs a strong first line. Keep each under ${v.platform === "X / Twitter" ? "280 characters" : "180 words"}.`,
  },
  {
    id: "slides",
    name: "Slides",
    tagline: "Decks in minutes",
    description: "Draft a story-driven presentation outline with slide titles, bullets and speaker notes.",
    kind: "text",
    cta: "Build outline",
    system:
      "You are ORBIT Slides, a presentation director. Return a slide-by-slide outline in markdown. Every slide has a title, 2-4 short bullets and one speaker note line starting with 'Note:'. No filler slides.",
    fields: [
      { name: "topic", label: "Deck topic", type: "textarea", placeholder: "e.g. Q1 studio review for a small product team" },
      { name: "count", label: "Slides", type: "select", options: ["5", "8", "12"] },
      { name: "style", label: "Style", type: "select", options: ["Minimal", "Bold", "Editorial"] },
    ],
    buildPrompt: (v) => `Outline a ${v.count}-slide ${v.style} deck about: ${v.topic}. End with a closing slide that states the decision or next step.`,
  },
  {
    id: "website",
    name: "Website",
    tagline: "Pages that convert",
    description: "Generate a complete page structure with copy blocks, hierarchy and section intent.",
    kind: "text",
    cta: "Generate page",
    system:
      "You are ORBIT Website, a landing page strategist. Return a page blueprint in markdown: HERO (headline, subhead, primary CTA, secondary CTA), then sections with real copy, and a final CTA. Keep claims honest and specific; never invent testimonials or metrics.",
    fields: [
      { name: "product", label: "Product or project", type: "textarea", placeholder: "e.g. A subscription box for specialty coffee" },
      { name: "audience", label: "Audience", type: "text", placeholder: "e.g. Urban coffee enthusiasts" },
      { name: "vibe", label: "Vibe", type: "select", options: ["Clean", "Premium", "Playful", "Technical"] },
    ],
    buildPrompt: (v) => `Write the landing page blueprint for ${v.product}. Audience: ${v.audience}. Visual vibe: ${v.vibe}.`,
  },
  {
    id: "video",
    name: "Video",
    tagline: "Concepts and storyboards",
    description: "Turn an idea into a shot-by-shot concept with hook, pacing and a call to action.",
    kind: "text",
    cta: "Develop concept",
    system:
      "You are ORBIT Video, a director. Return a storyboard in markdown: a hook line, 5-8 shots with visual description and on-screen text, then audio direction and a CTA. Be practical for a solo creator.",
    fields: [
      { name: "concept", label: "Concept", type: "textarea", placeholder: "e.g. 30 seconds explaining why I build in public" },
      { name: "duration", label: "Duration", type: "select", options: ["15 seconds", "30 seconds", "60 seconds"] },
      { name: "style", label: "Style", type: "select", options: ["Cinematic", "Documentary", "Fast-cut", "Calm"] },
    ],
    buildPrompt: (v) => `Develop a ${v.duration} ${v.style} video concept: ${v.concept}.`,
  },
  {
    id: "image",
    name: "Image",
    tagline: "Monochrome art direction",
    description: "Generate a visual from a prompt. Provider keys stay on the server; nothing is faked.",
    kind: "image",
    cta: "Generate image",
    system: "",
    fields: [
      { name: "prompt", label: "Describe the image", type: "textarea", placeholder: "e.g. Abstract orbital sculpture, brushed steel, soft studio light" },
      { name: "style", label: "Style", type: "select", options: ["Monochrome", "Editorial", "3D render", "Abstract"] },
      { name: "aspect", label: "Aspect ratio", type: "select", options: ["1:1", "16:9", "9:16"] },
    ],
    buildPrompt: (v) => `${v.prompt}. Style: ${v.style}. Composition should feel premium, minimal and cohesive with a black-and-white brand.`,
  },
];

export function getTool(id: string): ToolDef | undefined {
  return TOOLS.find((t) => t.id === id);
}

export const ASPECT_SIZES: Record<string, string> = {
  "1:1": "1024x1024",
  "16:9": "1536x1024",
  "9:16": "1024x1536",
};

export const AI_SETUP_STEPS = [
  "Add AI_API_KEY and AI_BASE_URL (an OpenAI-compatible endpoint) to .env.local",
  "Optionally set AI_CHAT_MODEL and AI_IMAGE_MODEL to pick providers",
  "Restart the dev server — keys stay server-side, never in the browser",
];
