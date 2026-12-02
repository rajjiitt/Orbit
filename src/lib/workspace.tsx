"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { TOOLS } from "@/lib/tools";
import { uid } from "@/lib/utils";
import type { Activity, Output, Profile, Project, ToolId } from "@/lib/types";

const DEMO_KEY = "orbit.demo.v1";

type Mode = "cloud" | "demo";

type AiStatus = { text: boolean; image: boolean; textModel: string; imageModel: string };

type Store = {
  ready: boolean;
  mode: Mode;
  userId: string | null;
  email: string | null;
  profile: Profile;
  projects: Project[];
  outputs: Output[];
  activities: Activity[];
  ai: AiStatus;
  createProject: (input: { name: string; description?: string; folder?: string; tags?: string[] }) => Promise<Project | null>;
  updateProject: (id: string, patch: Partial<Omit<Project, "id" | "created_at">>) => Promise<void>;
  renameProject: (id: string, name: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  setArchived: (id: string, archived: boolean) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  addOutput: (input: { tool: ToolId; title: string; prompt: string; kind: "text" | "image"; content: string; project_id: string | null }) => Promise<Output | null>;
  updateOutput: (id: string, patch: Partial<Pick<Output, "title" | "project_id" | "share_token">>) => Promise<void>;
  deleteOutput: (id: string) => Promise<void>;
  saveProfile: (patch: Partial<Profile>) => Promise<void>;
  signOut: () => Promise<void>;
};

const defaultProfile: Profile = { name: "", handle: "", focus: "Creative studio", onboarded: false };

const WorkspaceContext = createContext<Store | null>(null);

function seed(): { profile: Profile; projects: Project[]; outputs: Output[]; activities: Activity[] } {
  const now = Date.now();
  const iso = (offset: number) => new Date(now - offset).toISOString();
  const p1: Project = {
    id: uid(),
    name: "Portfolio revamp",
    description: "A quieter, faster personal site with case studies instead of cards.",
    folder: "Personal",
    tags: ["web", "design"],
    favorite: true,
    archived: false,
    created_at: iso(864e5 * 6),
    updated_at: iso(36e5 * 5),
  };
  const p2: Project = {
    id: uid(),
    name: "Product launch kit",
    description: "Announcement posts, a landing page and a 30s teaser for the next release.",
    folder: "Work",
    tags: ["launch", "content"],
    favorite: false,
    archived: false,
    created_at: iso(864e5 * 3),
    updated_at: iso(36e5 * 26),
  };
  return {
    profile: { ...defaultProfile },
    projects: [p1, p2],
    outputs: [],
    activities: [
      { id: uid(), kind: "project", label: "Created project · Product launch kit", project_id: p2.id, created_at: iso(864e5 * 3) },
      { id: uid(), kind: "project", label: "Created project · Portfolio revamp", project_id: p1.id, created_at: iso(864e5 * 6) },
    ],
  };
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>(isSupabaseConfigured ? "cloud" : "demo");
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [projects, setProjects] = useState<Project[]>([]);
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [ai, setAi] = useState<AiStatus>({ text: false, image: false, textModel: "", imageModel: "" });
  const hydrated = useRef(false);

  useEffect(() => {
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((s) =>
        setAi({
          text: Boolean(s?.text?.configured),
          image: Boolean(s?.image?.configured),
          textModel: s?.text?.model ?? "",
          imageModel: s?.image?.model ?? "",
        }),
      )
      .catch(() => {});
  }, []);

  const loadCloud = useCallback(async () => {
    const supabase = getSupabaseBrowser();
    if (!supabase) return false;
    const { data: claimData } = await supabase.auth.getClaims();
    const claims = claimData?.claims;
    if (!claims?.sub) return false;

    setMode("cloud");
    setUserId(claims.sub);
    setEmail((claims.email as string | undefined) ?? null);

    const [profileRes, projectsRes, outputsRes, activitiesRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", claims.sub).maybeSingle(),
      supabase.from("projects").select("*").eq("user_id", claims.sub).order("updated_at", { ascending: false }),
      supabase.from("outputs").select("*").eq("user_id", claims.sub).order("created_at", { ascending: false }).limit(300),
      supabase.from("activities").select("*").eq("user_id", claims.sub).order("created_at", { ascending: false }).limit(60),
    ]);

    if (profileRes.data) {
      setProfile({
        name: profileRes.data.name ?? "",
        handle: profileRes.data.handle ?? "",
        focus: profileRes.data.focus ?? "Creative studio",
        onboarded: Boolean(profileRes.data.onboarded),
      });
    } else {
      await supabase.from("profiles").upsert({ id: claims.sub, name: (claims.email as string | undefined)?.split("@")[0] ?? "Creator" });
      setProfile({ ...defaultProfile, name: (claims.email as string | undefined)?.split("@")[0] ?? "Creator" });
    }
    setProjects((projectsRes.data ?? []) as Project[]);
    setOutputs((outputsRes.data ?? []) as Output[]);
    setActivities((activitiesRes.data ?? []) as Activity[]);
    return true;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      try {
        const raw = localStorage.getItem(DEMO_KEY);
        const data = raw ? JSON.parse(raw) : seed();
        setProfile(data.profile ?? defaultProfile);
        setProjects(data.projects ?? []);
        setOutputs(data.outputs ?? []);
        setActivities(data.activities ?? []);
        if (!raw) localStorage.setItem(DEMO_KEY, JSON.stringify(data));
      } catch {
        const data = seed();
        setProfile(data.profile);
        setProjects(data.projects);
        setActivities(data.activities);
      }
      setMode("demo");
      setReady(true);
      return;
    }
    loadCloud()
      .then((ok) => {
        if (!ok) {
          setMode("demo");
          const raw = typeof window !== "undefined" ? localStorage.getItem(DEMO_KEY) : null;
          const data = raw ? JSON.parse(raw) : seed();
          setProfile(data.profile ?? defaultProfile);
          setProjects(data.projects ?? []);
          setOutputs(data.outputs ?? []);
          setActivities(data.activities ?? []);
        }
      })
      .finally(() => setReady(true));
  }, [loadCloud]);

  useEffect(() => {
    if (!ready || mode !== "demo" || !hydrated.current) return;
    localStorage.setItem(DEMO_KEY, JSON.stringify({ profile, projects, outputs, activities }));
  }, [ready, mode, profile, projects, outputs, activities]);

  useEffect(() => {
    if (ready) hydrated.current = true;
  }, [ready]);

  const db = () => getSupabaseBrowser();

  const logActivity = useCallback(
    async (label: string, kind: Activity["kind"], projectId: string | null = null) => {
      const row: Activity = { id: uid(), kind, label, project_id: projectId, created_at: new Date().toISOString() };
      setActivities((a) => [row, ...a].slice(0, 60));
      if (mode === "cloud" && userId) {
        await db()?.from("activities").insert({ id: row.id, user_id: userId, kind, label, project_id: projectId, created_at: row.created_at });
      }
    },
    [mode, userId],
  );

  const createProject: Store["createProject"] = async ({ name, description = "", folder = "Inbox", tags = [] }) => {
    const now = new Date().toISOString();
    const project: Project = {
      id: uid(),
      name: name.trim() || "Untitled project",
      description,
      folder,
      tags,
      favorite: false,
      archived: false,
      created_at: now,
      updated_at: now,
    };
    setProjects((p) => [project, ...p]);
    if (mode === "cloud" && userId) {
      const { error } = await db()!.from("projects").insert({ ...project, user_id: userId });
      if (error) {
        setProjects((p) => p.filter((x) => x.id !== project.id));
        return null;
      }
    }
    await logActivity(`Created project · ${project.name}`, "project", project.id);
    return project;
  };

  const updateProject: Store["updateProject"] = async (id, patch) => {
    const updated_at = new Date().toISOString();
    setProjects((p) => p.map((x) => (x.id === id ? { ...x, ...patch, updated_at } : x)));
    if (mode === "cloud" && userId) {
      await db()!.from("projects").update({ ...patch, updated_at }).eq("id", id).eq("user_id", userId);
    }
  };

  const renameProject: Store["renameProject"] = async (id, name) => {
    const clean = name.trim();
    if (!clean) return;
    await updateProject(id, { name: clean });
    await logActivity(`Renamed project · ${clean}`, "project", id);
  };

  const duplicateProject: Store["duplicateProject"] = async (id) => {
    const source = projects.find((p) => p.id === id);
    if (!source) return;
    const now = new Date().toISOString();
    const copy: Project = { ...source, id: uid(), name: `${source.name} copy`, favorite: false, created_at: now, updated_at: now };
    setProjects((p) => [copy, ...p]);
    if (mode === "cloud" && userId) await db()!.from("projects").insert({ ...copy, user_id: userId });
    await logActivity(`Duplicated · ${source.name}`, "project", copy.id);
  };

  const toggleFavorite: Store["toggleFavorite"] = async (id) => {
    const project = projects.find((p) => p.id === id);
    if (!project) return;
    await updateProject(id, { favorite: !project.favorite });
  };

  const setArchived: Store["setArchived"] = async (id, archived) => {
    const project = projects.find((p) => p.id === id);
    await updateProject(id, { archived });
    if (project) await logActivity(`${archived ? "Archived" : "Restored"} · ${project.name}`, "project", id);
  };

  const deleteProject: Store["deleteProject"] = async (id) => {
    const project = projects.find((p) => p.id === id);
    setProjects((p) => p.filter((x) => x.id !== id));
    setOutputs((o) => o.filter((x) => x.project_id !== id));
    if (mode === "cloud" && userId) {
      await db()!.from("outputs").delete().eq("project_id", id).eq("user_id", userId);
      await db()!.from("projects").delete().eq("id", id).eq("user_id", userId);
    }
    if (project) await logActivity(`Deleted · ${project.name}`, "project", null);
  };

  const addOutput: Store["addOutput"] = async (input) => {
    const output: Output = { id: uid(), ...input, created_at: new Date().toISOString() };
    setOutputs((o) => [output, ...o]);
    if (mode === "cloud" && userId) {
      const { error } = await db()!.from("outputs").insert({ ...output, user_id: userId });
      if (error) {
        setOutputs((o) => o.filter((x) => x.id !== output.id));
        return null;
      }
    }
    const toolName = TOOLS.find((t) => t.id === input.tool)?.name ?? input.tool;
    await logActivity(`Generated ${toolName.toLowerCase()} · ${output.title.slice(0, 48)}`, "output", input.project_id);
    return output;
  };

  const updateOutput: Store["updateOutput"] = async (id, patch) => {
    setOutputs((o) => o.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    if (mode === "cloud" && userId) await db()!.from("outputs").update(patch).eq("id", id).eq("user_id", userId);
  };

  const deleteOutput: Store["deleteOutput"] = async (id) => {
    setOutputs((o) => o.filter((x) => x.id !== id));
    if (mode === "cloud" && userId) await db()!.from("outputs").delete().eq("id", id).eq("user_id", userId);
  };

  const saveProfile: Store["saveProfile"] = async (patch) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    if (mode === "cloud" && userId) {
      await db()!.from("profiles").upsert({ id: userId, ...next });
    }
  };

  const signOut = async () => {
    if (mode === "cloud") await db()?.auth.signOut();
    window.location.href = "/";
  };

  return (
    <WorkspaceContext.Provider
      value={{
        ready,
        mode,
        userId,
        email,
        profile,
        projects,
        outputs,
        activities,
        ai,
        createProject,
        updateProject,
        renameProject,
        duplicateProject,
        toggleFavorite,
        setArchived,
        deleteProject,
        addOutput,
        updateOutput,
        deleteOutput,
        saveProfile,
        signOut,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
