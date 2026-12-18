"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Code2,
  Eye,
  Database,
  Settings,
  Github,
  Sparkles,
} from "lucide-react";
import ChatPanel from "@/components/ChatPanel";
import CodePanel from "@/components/CodePanel";
import PreviewPanel from "@/components/PreviewPanel";
import BackendPanel from "@/components/BackendPanel";
import {
  Project,
  Message,
  FileNode,
  BackendConfig,
  DEFAULT_FILES,
  cn,
} from "@/lib/utils";
import { v4 as uuidv4 } from "uuid";

type RightTab = "preview" | "code";

export default function BuilderPage() {
  const [project, setProject] = useState<Project | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>("preview");
  const [activePath, setActivePath] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showBackend, setShowBackend] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("vibe-project");
    if (saved) {
      try {
        const p: Project = JSON.parse(saved);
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
      localStorage.setItem("vibe-project", JSON.stringify(project));
    }
  }, [project]);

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
          backend: project.backend,
          history: project.messages.slice(-8),
          apiKey: apiKey || undefined,
        }),
      });

      const data = await res.json();

      if (data.error) {
        addMessage({
          role: "assistant",
          content: `Error: ${data.error}\n\nTip: Add a free Groq API key in Settings for real code generation.`,
        });
      } else {
        addMessage({
          role: "assistant",
          content: data.message || "Updated the project.",
        });
        if (data.files && Array.isArray(data.files)) {
          updateFiles(data.files);
          if (data.files[0]) setActivePath(data.files[0].path);
        }
      }
    } catch (err: any) {
      addMessage({
        role: "assistant",
        content:
          "Network error or API unavailable. You can edit code manually in the Code tab.\n\nTo enable AI: get a free key from https://console.groq.com and paste it in Settings.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!project) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-950 text-zinc-400">
        Loading...
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <header className="h-12 border-b border-zinc-800 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <span className="font-semibold text-sm tracking-tight">AI Vibe Builder</span>
          </div>
          <span className="text-zinc-600">|</span>
          <input
            value={project.name}
            onChange={(e) => setProject({ ...project, name: e.target.value })}
            className="bg-transparent text-sm text-zinc-300 focus:outline-none focus:text-white max-w-[180px]"
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowBackend(true)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition",
              project.backend.type !== "none"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            )}
          >
            <Database className="w-3.5 h-3.5" />
            {project.backend.type === "none" ? "Connect Backend" : project.backend.type}
          </button>

          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition"
            title="Settings / API Key"
          >
            <Settings className="w-4 h-4" />
          </button>

          <a
            href="https://github.com/kumarsumit68439-code/ai-vibe-builder"
            target="_blank"
            rel="noreferrer"
            className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition"
            title="GitHub"
          >
            <Github className="w-4 h-4" />
          </a>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <div className="w-[380px] shrink-0">
          <ChatPanel
            messages={project.messages}
            onSend={handleSend}
            isGenerating={isGenerating}
          />
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center gap-1 px-3 py-2 border-b border-zinc-800">
            <button
              onClick={() => setRightTab("preview")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition",
                rightTab === "preview" ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
            <button
              onClick={() => setRightTab("code")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition",
                rightTab === "code" ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              <Code2 className="w-3.5 h-3.5" /> Code
            </button>
          </div>

          <div className="flex-1 min-h-0">
            {rightTab === "preview" ? (
              <PreviewPanel htmlContent="" />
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

      {showBackend && (
        <BackendPanel
          config={project.backend}
          onChange={(backend) => setProject({ ...project, backend, updatedAt: Date.now() })}
          onClose={() => setShowBackend(false)}
        />
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-2xl p-5 space-y-4">
            <h2 className="font-medium text-zinc-100">Settings</h2>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Free AI API Key (Groq recommended)</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="gsk_... or sk-or-..."
                className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
              />
              <p className="text-xs text-zinc-500 mt-2">
                Get free key:{" "}
                <a href="https://console.groq.com" target="_blank" className="text-emerald-400 hover:underline">
                  console.groq.com
                </a>
              </p>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
