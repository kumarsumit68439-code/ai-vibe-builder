"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Code2,
  Eye,
  Database,
  Settings,
  Sparkles,
  MessageSquare,
  LogOut,
  User,
} from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import ChatPanel, { type AIProvider } from "@/components/ChatPanel";
import CodePanel from "@/components/CodePanel";
import PreviewPanel from "@/components/PreviewPanel";
import BackendPanel from "@/components/BackendPanel";
import {
  Project,
  Message,
  FileNode,
  DEFAULT_FILES,
  cn,
} from "@/lib/utils";
import { v4 as uuidv4 } from "uuid";

type MobileTab = "chat" | "preview" | "code";
type DesktopRightTab = "preview" | "code";

export default function BuilderPage() {
  const { data: session } = useSession();
  const [project, setProject] = useState<Project | null>(null);
  const [desktopRightTab, setDesktopRightTab] = useState<DesktopRightTab>("preview");
  const [mobileTab, setMobileTab] = useState<MobileTab>("chat");
  const [activePath, setActivePath] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showBackend, setShowBackend] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [provider, setProvider] = useState<AIProvider>("gemini");
  const [model, setModel] = useState("gemini-2.0-flash");
  const [creditsRemaining, setCreditsRemaining] = useState(5);
  const [creditsUsed, setCreditsUsed] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(5);

  useEffect(() => {
    const saved = localStorage.getItem("vibe-project");
    if (saved) {
      try {
        const p: Project = JSON.parse(saved);
        p.backend = { type: p.backend?.type || "none" };
        setProject(p);
        setActivePath(p.files[0]?.path || null);
        return;
      } catch {}
    }
    const newProject: Project = {
      id: uuidv4(),
      name: "Untitled App",
      messages: [],
      files: DEFAULT_FILES,
      backend: { type: "none" },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setProject(newProject);
    setActivePath(DEFAULT_FILES[0].path);
  }, []);

  useEffect(() => {
    if (project) {
      const safe = { ...project, backend: { type: project.backend?.type || "none" } };
      localStorage.setItem("vibe-project", JSON.stringify(safe));
    }
  }, [project]);

  useEffect(() => {
    fetch("/api/credits")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.remaining === "number") setCreditsRemaining(d.remaining);
        if (typeof d.used === "number") setCreditsUsed(d.used);
        if (typeof d.dailyLimit === "number") setDailyLimit(d.dailyLimit);
      })
      .catch(() => {});
  }, []);

  const updateFiles = useCallback((files: FileNode[]) => {
    setProject((p) => (p ? { ...p, files, updatedAt: Date.now() } : p));
  }, []);

  const updateFileContent = (path: string, content: string) => {
    if (!project) return;
    const files = project.files.map((f) =>
      f.path === path ? { ...f, content } : f
    );
    updateFiles(files);
  };

  const addMessage = (msg: Omit<Message, "id" | "timestamp">) => {
    setProject((p) => {
      if (!p) return p;
      return {
        ...p,
        messages: [
          ...p.messages,
          { ...msg, id: uuidv4(), timestamp: Date.now() },
        ],
        updatedAt: Date.now(),
      };
    });
  };

  const handleSend = async (text: string) => {
    if (!project) return;
    addMessage({ role: "user", content: text });
    setIsGenerating(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          files: project.files,
          backend: { type: project.backend.type },
          history: project.messages.slice(-8),
          apiKey: apiKey || undefined,
          model,
          provider,
        }),
      });

      const data = await res.json();

      if (data.credits) {
        setCreditsRemaining(data.credits.remaining ?? creditsRemaining);
        setCreditsUsed(data.credits.used ?? creditsUsed);
      }
      if (data.dailyLimit) setDailyLimit(data.dailyLimit);

      if (data.error) {
        addMessage({ role: "assistant", content: data.error });
      } else {
        addMessage({
          role: "assistant",
          content: data.message || "Updated the project.",
        });
        if (data.files && Array.isArray(data.files)) {
          updateFiles(data.files);
          if (data.files[0]) setActivePath(data.files[0].path);
          setDesktopRightTab("preview");
        }
      }
    } catch {
      addMessage({
        role: "assistant",
        content: "Network error. Add Gemini API key in Settings (aistudio.google.com/apikey).",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!project) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-zinc-950 text-zinc-400">
        Loading...
      </div>
    );
  }

  const chatProps = {
    messages: project.messages,
    onSend: handleSend,
    isGenerating,
    creditsRemaining,
    creditsUsed,
    dailyLimit,
    provider,
    model,
    onProviderChange: setProvider,
    onModelChange: setModel,
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <header className="h-12 shrink-0 border-b border-zinc-800 flex items-center justify-between px-3 safe-area">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <input
            value={project.name}
            onChange={(e) => setProject({ ...project, name: e.target.value })}
            className="bg-transparent text-sm text-zinc-200 focus:outline-none max-w-[140px] sm:max-w-[200px] truncate"
          />
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <span className="hidden sm:inline text-[11px] text-zinc-500 mr-1 tabular-nums">
            {creditsRemaining}/{dailyLimit}
          </span>
          <button
            onClick={() => setShowBackend(true)}
            className={cn(
              "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs transition",
              project.backend.type !== "none"
                ? "bg-emerald-500/15 text-emerald-400"
                : "text-zinc-400 hover:bg-zinc-800"
            )}
          >
            <Database className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {project.backend.type === "none" ? "Backend" : project.backend.type}
            </span>
          </button>

          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800"
          >
            <Settings className="w-4 h-4" />
          </button>

          <a href="/account" className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800" title="Account">
            <User className="w-4 h-4" />
          </a>

          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="hidden md:flex flex-1 min-h-0">
        <div className="w-[380px] shrink-0 border-r border-zinc-800">
          <ChatPanel {...chatProps} />
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center gap-1 px-3 py-2 border-b border-zinc-800">
            <button
              onClick={() => setDesktopRightTab("preview")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs",
                desktopRightTab === "preview" ? "bg-zinc-800 text-white" : "text-zinc-400"
              )}
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
            <button
              onClick={() => setDesktopRightTab("code")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs",
                desktopRightTab === "code" ? "bg-zinc-800 text-white" : "text-zinc-400"
              )}
            >
              <Code2 className="w-3.5 h-3.5" /> Code
            </button>
          </div>
          <div className="flex-1 min-h-0">
            {desktopRightTab === "preview" ? (
              <PreviewPanel files={project.files} />
            ) : (
              <CodePanel
                files={project.files}
                activePath={activePath}
                onSelectFile={setActivePath}
                onUpdateFile={updateFileContent}
              />
            )}
          </div>
        </div>
      </div>

      <div className="md:hidden flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-hidden">
          {mobileTab === "chat" && <ChatPanel {...chatProps} />}
          {mobileTab === "preview" && <PreviewPanel files={project.files} />}
          {mobileTab === "code" && (
            <CodePanel
              files={project.files}
              activePath={activePath}
              onSelectFile={setActivePath}
              onUpdateFile={updateFileContent}
            />
          )}
        </div>

        <nav className="shrink-0 border-t border-zinc-800 bg-zinc-950 pb-safe">
          <div className="flex items-center justify-around h-14">
            <button
              onClick={() => setMobileTab("chat")}
              className={cn(
                "flex flex-col items-center gap-0.5 px-4 py-1 min-w-[64px]",
                mobileTab === "chat" ? "text-emerald-400" : "text-zinc-500"
              )}
            >
              <MessageSquare className="w-5 h-5" />
              <span className="text-[10px]">Chat</span>
            </button>
            <button
              onClick={() => setMobileTab("preview")}
              className={cn(
                "flex flex-col items-center gap-0.5 px-4 py-1 min-w-[64px]",
                mobileTab === "preview" ? "text-emerald-400" : "text-zinc-500"
              )}
            >
              <Eye className="w-5 h-5" />
              <span className="text-[10px]">Preview</span>
            </button>
            <button
              onClick={() => setMobileTab("code")}
              className={cn(
                "flex flex-col items-center gap-0.5 px-4 py-1 min-w-[64px]",
                mobileTab === "code" ? "text-emerald-400" : "text-zinc-500"
              )}
            >
              <Code2 className="w-5 h-5" />
              <span className="text-[10px]">Code</span>
            </button>
          </div>
        </nav>
      </div>

      {showBackend && (
        <BackendPanel
          config={project.backend}
          onChange={(backend) =>
            setProject({ ...project, backend: { type: backend.type }, updatedAt: Date.now() })
          }
          onClose={() => setShowBackend(false)}
        />
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-zinc-900 border border-zinc-700 rounded-t-2xl sm:rounded-2xl p-5 space-y-4 pb-safe">
            <h2 className="font-medium text-zinc-100">Settings</h2>
            {session?.user && (
              <p className="text-xs text-zinc-400">
                Signed in as {session.user.email || session.user.name}
              </p>
            )}
            <p className="text-xs text-zinc-400">
              Credits: {creditsRemaining}/{dailyLimit} (used {creditsUsed} today)
            </p>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">
                AI API Key (Gemini free)
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIza... or gsk_..."
                className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
              />
              <p className="text-xs text-zinc-500 mt-2">
                Gemini: aistudio.google.com/apikey · Or GEMINI_API_KEY on Vercel
              </p>
            </div>
            <button
              onClick={() => setShowSettings(false)}
              className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
