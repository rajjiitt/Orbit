export type ToolId = "writer" | "image" | "slides" | "website" | "video" | "content";

export interface Project {
  id: string;
  name: string;
  description: string;
  folder: string;
  tags: string[];
  favorite: boolean;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Output {
  id: string;
  project_id: string | null;
  tool: ToolId;
  title: string;
  prompt: string;
  kind: "text" | "image";
  content: string;
  share_token?: string | null;
  created_at: string;
}

export interface Activity {
  id: string;
  kind: "project" | "output" | "account";
  label: string;
  project_id?: string | null;
  created_at: string;
}

export interface Profile {
  name: string;
  handle: string;
  focus: string;
  onboarded: boolean;
}
