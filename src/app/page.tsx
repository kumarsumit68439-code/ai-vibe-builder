"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Code2, Eye, Database, Settings, Sparkles, MessageSquare, LogOut, User, Wand2,
  Menu, X, LayoutGrid, Rocket, Gift, KeyRound, PanelLeftClose, PanelLeft,
} from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import ChatPanel from "@/components/ChatPanel";
import { type AIProvider } from "@/lib/ai-models";
import CodePanel from "@/components/CodePanel";
import PreviewPanel from "@/components/PreviewPanel";
import BackendPanel from "@/components/BackendPanel";
import SkillsPanel from "@/components/SkillsPanel";
import WorkshopGate from "@/components/WorkshopGate";
import {
  Project, Workshop, Message, FileNode, DEFAULT_FILES, Skill, cn,
} from "@/lib/utils";
import { v4 as uuidv4 } from "uuid";

type MobileTab = "chat" | "preview" | "code";
type DesktopRightTab = "preview" | "code";

export default function BuilderPage() {
  const { data: session } = useSession();
  const [project, setProject] = useState<Project | null>(null);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [activeWorkshopId, setActiveWorkshopId] = useState<string | null>(null);
  const [desktopRightTab, setDesktopRightTab] = useState<DesktopRightTab>("preview");
  const [mobileTab, setMobileTab] = useState<MobileTab>("chat");
  const [activePath, setActivePath] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showBackend, setShowBackend] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNav, setShowNav] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const [provider, setProvider] = useState<AIProvider>("free");
  const [model, setModel] = useState("free/glm-5.3-flash");
  const [creditsRemaining, setCreditsRemaining] = useState(5);
  const [creditsUsed, setCreditsUsed] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(5);
  const [bonusCredits, setBonusCredits] = useState(0);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [activeSkillId, setActiveSkillId] = useState<string | null>(null);
  const [activityLabel, setActivityLabel] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const userKey =
    (session?.user as { id?: string } | undefined)?.id || session?.user?.email || null;

  useEffect(() => {
    if (!userKey) return;
    let cancelled = false;
    (async () => {
      try {
        const sk = await fetch("/api/skills").then((r) => r.json()).catch(() => ({}));
        if (!cancelled && sk.configured && Array.isArray(sk.skills)) setSkills(sk.skills);
      } catch {}
      try {
        const wsRaw = localStorage.getItem(`vibe-workshops:${userKey}`);
        const prRaw = localStorage.getItem(`vibe-projects:${userKey}`);
        const activeWs = localStorage.getItem(`vibe-active-workshop:${userKey}`);
        const activePr = localStorage.getItem(`vibe-active-project:${userKey}`);
        let wsList: Workshop[] = wsRaw ? JSON.parse(wsRaw) : [];
        let prList: Project[] = prRaw ? JSON.parse(prRaw) : [];
        if (!prList.length) {
          const legacy = localStorage.getItem(`vibe-project:${userKey}`);
          if (legacy) {
            try {
              const p: Project = JSON.parse(legacy);
              p.id = p.id || uuidv4();
              p.backend = { type: p.backend?.type || "none" };
              if (!wsList.length) {
                const w: Workshop = {
                  id: uuidv4(), name: "My Workshop", projectIds: [p.id],
                  createdAt: Date.now(), updatedAt: Date.now(),
                };
                p.workshopId = w.id;
                wsList = [w];
              } else {
                p.workshopId = wsList[0].id;
                if (!wsList[0].projectIds.includes(p.id)) wsList[0].projectIds.push(p.id);
              }
              prList = [p];
            } catch {}
          }
        }
        if (cancelled) return;
        setWorkshops(wsList);
        setAllProjects(prList);
        const wsId = activeWs && wsList.some((w) => w.id === activeWs) ? activeWs : null;
        setActiveWorkshopId(wsId);
        if (wsId && activePr) {
          const found = prList.find((p) => p.id === activePr);
          if (found) {
            found.backend = { type: found.backend?.type || "none" };
            setProject(found);
            setActivePath(found.files?.[0]?.path || null);
          }
        }
        try {
          const q = new URLSearchParams(window.location.search).get("open");
          if (q) {
            const found = prList.find((x) => x.id === q);
            if (found) {
              found.backend = { type: found.backend?.type || "none" };
              setProject(found);
              setActivePath(found.files?.[0]?.path || null);
              if (found.workshopId) setActiveWorkshopId(found.workshopId);
            }
          }
        } catch {}
        try {
          const skl = localStorage.getItem(`vibe-skills:${userKey}`);
          if (skl) setSkills(JSON.parse(skl));
          const as = localStorage.getItem(`vibe-active-skill:${userKey}`);
          if (as) setActiveSkillId(as === "null" ? null : as);
        } catch {}
      } catch {}
      if (!cancelled) setHydrated(true);
    })();
    return () => { cancelled = true; };
  }, [userKey]);

  useEffect(() => {
    if (!userKey || !hydrated) return;
    localStorage.setItem(`vibe-workshops:${userKey}`, JSON.stringify(workshops));
    localStorage.setItem(`vibe-projects:${userKey}`, JSON.stringify(allProjects));
    if (activeWorkshopId) localStorage.setItem(`vibe-active-workshop:${userKey}`, activeWorkshopId);
    if (project?.id) localStorage.setItem(`vibe-active-project:${userKey}`, project.id);
  }, [userKey, hydrated, workshops, allProjects, activeWorkshopId, project?.id]);

  useEffect(() => {
    if (!userKey || !project) return;
    setAllProjects((list) => {
      const idx = list.findIndex((p) => p.id === project.id);
      if (idx >= 0) {
        const next = [...list];
        next[idx] = project;
        return next;
      }
      return [...list, project];
    });
    const safe = { ...project, backend: { type: project.backend?.type || "none" } };
    localStorage.setItem(`vibe-project:${userKey}`, JSON.stringify(safe));
    const t = setTimeout(() => {
      fetch("/api/project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: project.name,
          files: project.files,
          messages: project.messages,
          backendType: project.backend?.type || "none",
          activeSkillId,
        }),
      }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [project, userKey, activeSkillId]);

  useEffect(() => {
    if (!userKey) return;
    localStorage.setItem(`vibe-skills:${userKey}`, JSON.stringify(skills));
    localStorage.setItem(`vibe-active-skill:${userKey}`, activeSkillId || "null");
  }, [skills, activeSkillId, userKey]);

  useEffect(() => {
    fetch("/api/credits")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.remaining === "number") setCreditsRemaining(d.remaining);
        if (typeof d.used === "number") setCreditsUsed(d.used);
        if (typeof d.dailyLimit === "number") setDailyLimit(d.dailyLimit);
        if (typeof d.bonus === "number") setBonusCredits(d.bonus);
      })
      .catch(() => {});
  }, []);

  const updateFiles = useCallback((files: FileNode[]) => {
    setProject((p) => (p ? { ...p, files, updatedAt: Date.now() } : p));
  }, []);

  const updateFileContent = (path: string, content: string) => {
    if (!project) return;
    updateFiles(project.files.map((f) => (f.path === path ? { ...f, content } : f)));
  };

  const addMessage = (msg: Omit<Message, "id" | "timestamp">) => {
    setProject((p) => {
      if (!p) return p;
      return {
        ...p,
        messages: [...p.messages, { ...msg, id: uuidv4(), timestamp: Date.now() }],
        updatedAt: Date.now(),
      };
    });
  };

  const handleSend = async (text: string) => {
    if (!project) return;
    addMessage({ role: "user", content: text });
    if (
      project.messages.length === 0 &&
      (!project.name || project.name === "Untitled App" || project.name.startsWith("New "))
    ) {
      const autoName = text.trim().slice(0, 48).replace(/\s+/g, " ") || "New Project";
      setProject((p) => (p ? { ...p, name: autoName, updatedAt: Date.now() } : p));
    }
    setIsGenerating(true);
    const parts: string[] = ["Generating"];
    const active = skills.find((s) => s.id === activeSkillId);
    if (active) parts.push(`skill: ${active.name}`);
    if (project.backend?.type && project.backend.type !== "none") {
      parts.push(`backend: ${project.backend.type}`);
    }
    setActivityLabel(parts.join(" · "));
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          files: project.files,
          backend: { type: project.backend.type },
          history: project.messages.slice(-8),
          model,
          provider,
          skillInstructions: active?.instructions,
          skillName: active?.name,
        }),
      });
      const data = await res.json();
      if (data.credits) {
        setCreditsRemaining(data.credits.remaining ?? creditsRemaining);
        setCreditsUsed(data.credits.used ?? creditsUsed);
        if (typeof data.credits.bonus === "number") setBonusCredits(data.credits.bonus);
      }
      if (data.dailyLimit) setDailyLimit(data.dailyLimit);
      if (data.error) {
        addMessage({ role: "assistant", content: data.error });
      } else {
        addMessage({ role: "assistant", content: data.message || "Updated." });
        if (data.files && Array.isArray(data.files) && data.files.length) {
          updateFiles(data.files);
          const main =
            data.files.find(
              (f: { path: string }) => f.path === "app/page.tsx" || f.path.endsWith("page.tsx")
            ) || data.files[0];
          if (main?.path) setActivePath(main.path);
          setDesktopRightTab("preview");
          if (typeof window !== "undefined" && window.innerWidth < 768) setMobileTab("preview");
        }
      }
    } catch {
      addMessage({ role: "assistant", content: "Network error. Try again." });
    } finally {
      setIsGenerating(false);
      setActivityLabel(null);
    }
  };

  const handleCreateWorkshop = (name: string) => {
    const w: Workshop = {
      id: uuidv4(), name, projectIds: [], createdAt: Date.now(), updatedAt: Date.now(),
    };
    setWorkshops((prev) => [...prev, w]);
    setActiveWorkshopId(w.id);
    setProject(null);
  };

  const handleSelectWorkshop = (id: string) => {
    if (!id) { setActiveWorkshopId(null); setProject(null); return; }
    setActiveWorkshopId(id);
    setProject(null);
  };

  const handleCreateProject = (workshopId: string, name: string) => {
    const p: Project = {
      id: uuidv4(), name, workshopId, messages: [],
      files: DEFAULT_FILES.map((f) => ({ ...f })),
      backend: { type: "none" }, createdAt: Date.now(), updatedAt: Date.now(),
    };
    setAllProjects((prev) => [...prev, p]);
    setWorkshops((prev) =>
      prev.map((w) =>
        w.id === workshopId
          ? { ...w, projectIds: [...w.projectIds, p.id], updatedAt: Date.now() }
          : w
      )
    );
    setProject(p);
    setActivePath(p.files[0]?.path || null);
  };

  const handleSelectProject = (projectId: string) => {
    const found = allProjects.find((p) => p.id === projectId);
    if (found) {
      found.backend = { type: found.backend?.type || "none" };
      setProject({ ...found });
      setActivePath(found.files?.[0]?.path || null);
    }
  };

  const handleDeleteProject = (projectId: string) => {
    setAllProjects((prev) => prev.filter((p) => p.id !== projectId));
    setWorkshops((prev) =>
      prev.map((w) => ({ ...w, projectIds: w.projectIds.filter((id) => id !== projectId) }))
    );
    if (project?.id === projectId) setProject(null);
  };

  if (!userKey || !hydrated) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-zinc-950 text-zinc-400">
        Loading...
      </div>
    );
  }

  if (!activeWorkshopId || !project) {
    return (
      <WorkshopGate
        workshops={workshops}
        projects={allProjects}
        activeWorkshopId={activeWorkshopId}
        activeProjectId={project?.id || null}
        onCreateWorkshop={handleCreateWorkshop}
        onSelectWorkshop={handleSelectWorkshop}
        onCreateProject={handleCreateProject}
        onSelectProject={handleSelectProject}
        onDeleteProject={handleDeleteProject}
      />
    );
  }

  const chatProps = {
    messages: project.messages,
    onSend: handleSend,
    isGenerating,
    creditsRemaining: creditsRemaining + bonusCredits,
    creditsUsed,
    dailyLimit,
    provider,
    model,
    onProviderChange: setProvider,
    onModelChange: setModel,
    activeSkillName: skills.find((s) => s.id === activeSkillId)?.name || null,
    backendType: project.backend?.type || "none",
    activityLabel,
  };

  const activeSkillName = skills.find((s) => s.id === activeSkillId)?.name;

  return (
    <div className="h-[100dvh] flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <header className="h-12 shrink-0 border-b border-zinc-800 flex items-center justify-between px-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setShowNav(true)}
            className="p-2 rounded-lg text-zinc-300 hover:bg-zinc-800 shrink-0"
            title="Menu"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <input
            value={project.name}
            onChange={(e) => setProject({ ...project, name: e.target.value })}
            className="bg-transparent text-sm text-zinc-200 focus:outline-none max-w-[120px] sm:max-w-[180px] truncate"
          />
          <button
            type="button"
            onClick={() => setProject(null)}
            className="text-[10px] px-2 py-0.5 rounded-full border border-zinc-700 text-zinc-500 hover:text-zinc-300 shrink-0"
            title="Switch project"
          >
            Projects
          </button>
          {activeSkillName && (
            <span className="hidden sm:inline text-[10px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 truncate max-w-[90px]">
              {activeSkillName}
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <span className="hidden sm:inline text-[11px] text-zinc-500 mr-1 tabular-nums">{creditsRemaining + bonusCredits}c</span>
          <button
            onClick={() => setShowBackend(true)}
            className={cn(
              "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs",
              project.backend.type !== "none" ? "bg-emerald-500/15 text-emerald-400" : "text-zinc-400 hover:bg-zinc-800"
            )}
          >
            <Database className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setShowSkills(true)} className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800" title="Skills">
            <Wand2 className="w-4 h-4" />
          </button>
          <button onClick={() => setShowNav(true)} className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800" title="Pages menu">
            <PanelLeft className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="hidden md:flex flex-1 min-h-0">
        <div className="w-[380px] shrink-0 border-r border-zinc-800">
          <ChatPanel {...chatProps} />
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center gap-1 px-3 py-2 border-b border-zinc-800">
            <button onClick={() => setDesktopRightTab("preview")} className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs", desktopRightTab === "preview" ? "bg-zinc-800 text-white" : "text-zinc-400")}>
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
            <button onClick={() => setDesktopRightTab("code")} className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs", desktopRightTab === "code" ? "bg-zinc-800 text-white" : "text-zinc-400")}>
              <Code2 className="w-3.5 h-3.5" /> Code
            </button>
          </div>
          <div className="flex-1 min-h-0">
            {desktopRightTab === "preview" ? (
              <PreviewPanel files={project.files} />
            ) : (
              <CodePanel files={project.files} activePath={activePath} onSelectFile={setActivePath} onUpdateFile={updateFileContent} />
            )}
          </div>
        </div>
      </div>

      <div className="md:hidden flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-hidden">
          {mobileTab === "chat" && <ChatPanel {...chatProps} />}
          {mobileTab === "preview" && <PreviewPanel files={project.files} />}
          {mobileTab === "code" && (
            <CodePanel files={project.files} activePath={activePath} onSelectFile={setActivePath} onUpdateFile={updateFileContent} />
          )}
        </div>
        <nav className="shrink-0 border-t border-zinc-800 bg-zinc-950">
          <div className="flex items-center justify-around h-14">
            {([["chat", MessageSquare, "Chat"], ["preview", Eye, "Preview"], ["code", Code2, "Code"]] as const).map(
              ([id, Icon, label]) => (
                <button key={id} onClick={() => setMobileTab(id)} className={cn("flex flex-col items-center gap-0.5 px-4 py-1 min-w-[64px]", mobileTab === id ? "text-emerald-400" : "text-zinc-500")}>
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px]">{label}</span>
                </button>
              )
            )}
          </div>
        </nav>
      </div>

      {showNav && (
        <div className="fixed inset-0 z-[60] flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowNav(false)} />
          <aside className="relative z-10 w-[min(100%,300px)] h-full max-h-[100dvh] bg-zinc-950 border-r border-zinc-800 flex flex-col shadow-2xl">
            <div className="h-12 shrink-0 px-4 border-b border-zinc-800 flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-100">Menu</span>
              <button type="button" onClick={() => setShowNav(false)} className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-1">
              <p className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-zinc-600">Pages</p>
              <a href="/apps" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
                <LayoutGrid className="w-4 h-4 text-emerald-400 shrink-0" /> My Apps / Games
              </a>
              <a href="/publish" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
                <Rocket className="w-4 h-4 text-sky-400 shrink-0" /> Publish
              </a>
              <a href="/claim" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
                <Gift className="w-4 h-4 text-amber-400 shrink-0" /> Credits ({creditsRemaining + bonusCredits})
              </a>
              <a href="/secrets" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
                <KeyRound className="w-4 h-4 text-violet-400 shrink-0" /> Secrets / Env
              </a>
              <a href="/account" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
                <User className="w-4 h-4 text-zinc-400 shrink-0" /> Account
              </a>
              <div className="h-px bg-zinc-800 my-2" />
              <p className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-zinc-600">Project</p>
              <button type="button" onClick={() => { setShowNav(false); setProject(null); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800 text-left">
                <PanelLeftClose className="w-4 h-4 text-zinc-400 shrink-0" /> Workshops & Projects
              </button>
              <button type="button" onClick={() => { setShowNav(false); setShowBackend(true); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800 text-left">
                <Database className="w-4 h-4 text-emerald-400 shrink-0" /> Backend
              </button>
              <button type="button" onClick={() => { setShowNav(false); setShowSkills(true); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800 text-left">
                <Wand2 className="w-4 h-4 text-violet-400 shrink-0" /> Skills
              </button>
              <button type="button" onClick={() => { setShowNav(false); setShowSettings(true); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800 text-left">
                <Settings className="w-4 h-4 text-zinc-400 shrink-0" /> Settings
              </button>
              <div className="h-px bg-zinc-800 my-2" />
              <button type="button" onClick={() => signOut({ callbackUrl: "/login" })} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-zinc-800 text-left">
                <LogOut className="w-4 h-4 shrink-0" /> Sign out
              </button>
            </nav>
          </aside>
        </div>
      )}

      {showSkills && (
        <SkillsPanel
          skills={skills}
          activeSkillId={activeSkillId}
          onChange={setSkills}
          onSelect={setActiveSkillId}
          onClose={() => setShowSkills(false)}
          onCreateWithAI={async (name, goal) => {
            const res = await fetch("/api/generate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                prompt: `Create a reusable AI skill named "${name}". Goal: ${goal}. Reply with ONLY the skill system instructions text (no JSON, no code), 3-8 sentences.`,
                files: [], history: [], model, provider,
              }),
            });
            const data = await res.json();
            if (data.error) throw new Error(data.error);
            return data.message || goal;
          }}
        />
      )}

      {showBackend && (
        <BackendPanel
          config={project.backend}
          onChange={(b) => setProject({ ...project, backend: b })}
          onClose={() => setShowBackend(false)}
        />
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center" onClick={() => setShowSettings(false)}>
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-2xl p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-medium text-zinc-100">Settings</h2>
            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <a href="/apps" className="py-2 px-3 rounded-lg border border-emerald-500/30 text-emerald-300 text-center">My Apps</a>
              <a href="/publish" className="py-2 px-3 rounded-lg border border-sky-500/30 text-sky-300 text-center">Publish</a>
              <a href="/claim" className="py-2 px-3 rounded-lg border border-zinc-700 text-center">Credits</a>
              <a href="/secrets" className="py-2 px-3 rounded-lg border border-zinc-700 text-center">Secrets</a>
            </div>
            <button type="button" onClick={() => { setShowSettings(false); setProject(null); }} className="w-full text-left py-2 px-3 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-sm">Workshops & projects</button>
            <button onClick={() => setShowSettings(false)} className="w-full h-10 rounded-xl bg-zinc-800 text-sm">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
