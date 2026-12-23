"use client";

import { useState } from "react";
import {
  FolderKanban, Plus, ChevronRight, Trash2, Menu, X,
  LayoutGrid, Rocket, Gift, KeyRound, User,
} from "lucide-react";
import type { Workshop, Project } from "@/lib/utils";

interface WorkshopGateProps {
  workshops: Workshop[];
  projects: Project[];
  activeWorkshopId: string | null;
  activeProjectId: string | null;
  onCreateWorkshop: (name: string) => void;
  onSelectWorkshop: (id: string) => void;
  onCreateProject: (workshopId: string, name: string) => void;
  onSelectProject: (projectId: string) => void;
  onDeleteProject?: (projectId: string) => void;
}

function PagesDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <aside className="relative z-10 w-[min(100%,300px)] h-full max-h-[100dvh] bg-zinc-950 border-r border-zinc-800 flex flex-col shadow-2xl">
        <div className="h-12 shrink-0 px-4 border-b border-zinc-800 flex items-center justify-between">
          <span className="text-sm font-medium text-zinc-100">Pages</span>
          <button type="button" onClick={onClose} className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-1">
          <a href="/apps" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
            <LayoutGrid className="w-4 h-4 text-emerald-400 shrink-0" /> My Apps / Games
          </a>
          <a href="/publish" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
            <Rocket className="w-4 h-4 text-sky-400 shrink-0" /> Publish
          </a>
          <a href="/claim" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
            <Gift className="w-4 h-4 text-amber-400 shrink-0" /> Credits
          </a>
          <a href="/secrets" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
            <KeyRound className="w-4 h-4 text-violet-400 shrink-0" /> Secrets / Env
          </a>
          <a href="/account" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-200 hover:bg-zinc-800">
            <User className="w-4 h-4 text-zinc-400 shrink-0" /> Account
          </a>
        </nav>
      </aside>
    </div>
  );
}

export default function WorkshopGate({
  workshops,
  projects,
  activeWorkshopId,
  onCreateWorkshop,
  onSelectWorkshop,
  onCreateProject,
  onSelectProject,
  onDeleteProject,
}: WorkshopGateProps) {
  const [wsName, setWsName] = useState("");
  const [projName, setProjName] = useState("");
  const [showNav, setShowNav] = useState(false);
  const workshop = workshops.find((w) => w.id === activeWorkshopId) || null;
  const workshopProjects = workshop
    ? projects.filter((p) => workshop.projectIds.includes(p.id) || p.workshopId === workshop.id)
    : [];

  if (!workshop) {
    return (
      <div className="h-[100dvh] flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
        <div className="h-12 shrink-0 border-b border-zinc-800 flex items-center px-3 gap-2">
          <button type="button" onClick={() => setShowNav(true)} className="p-2 rounded-lg text-zinc-300 hover:bg-zinc-800" aria-label="Menu">
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm text-zinc-400">Workshop</span>
        </div>
        <PagesDrawer open={showNav} onClose={() => setShowNav(false)} />
        <div className="flex-1 overflow-y-auto overscroll-contain flex flex-col items-center justify-center p-6">
          <div className="w-full max-w-md space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30">
                <FolderKanban className="w-8 h-8 text-emerald-400" />
              </div>
              <h1 className="text-xl font-semibold">Create a Workshop</h1>
              <p className="text-sm text-zinc-500">
                Pehle workshop banao, uske andar projects, phir website build karo. Sab save rahega.
              </p>
            </div>
            {workshops.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">Your workshops</p>
                {workshops.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWorkshop(w.id)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-zinc-700 bg-zinc-900 hover:border-emerald-500/40 text-left"
                  >
                    <span className="font-medium text-sm">{w.name}</span>
                    <span className="text-xs text-zinc-500 flex items-center gap-1">
                      {w.projectIds.length} projects <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-wide text-zinc-500">New workshop</p>
              <div className="flex gap-2">
                <input
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  placeholder="Workshop name…"
                  className="flex-1 h-11 rounded-xl bg-zinc-900 border border-zinc-700 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && wsName.trim()) {
                      onCreateWorkshop(wsName.trim());
                      setWsName("");
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (wsName.trim()) {
                      onCreateWorkshop(wsName.trim());
                      setWsName("");
                    }
                  }}
                  className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Create
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <div className="h-12 shrink-0 border-b border-zinc-800 flex items-center px-3 gap-2">
        <button type="button" onClick={() => setShowNav(true)} className="p-2 rounded-lg text-zinc-300 hover:bg-zinc-800" aria-label="Menu">
          <Menu className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => onSelectWorkshop("")} className="text-xs text-zinc-500 hover:text-zinc-300">
          Workshops
        </button>
        <span className="text-zinc-700">/</span>
        <span className="text-sm text-zinc-200 truncate">{workshop.name}</span>
      </div>
      <PagesDrawer open={showNav} onClose={() => setShowNav(false)} />
      <div className="flex-1 overflow-y-auto overscroll-contain p-6">
        <div className="w-full max-w-md mx-auto space-y-6">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500">Projects</p>
            {workshopProjects.length === 0 && (
              <p className="text-sm text-zinc-500">Abhi koi project nahi. Naya banao.</p>
            )}
            {workshopProjects.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className="flex-1 flex items-center justify-between px-4 py-3 text-left hover:bg-zinc-800/80"
                >
                  <span className="font-medium text-sm">{p.name}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
                </button>
                {onDeleteProject && (
                  <button
                    type="button"
                    onClick={() => onDeleteProject(p.id)}
                    className="px-3 py-3 text-zinc-500 hover:text-red-400"
                    title="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500">New project</p>
            <div className="flex gap-2">
              <input
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Project name (e.g. Landing page)…"
                className="flex-1 h-11 rounded-xl bg-zinc-900 border border-zinc-700 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && projName.trim()) {
                    onCreateProject(workshop.id, projName.trim());
                    setProjName("");
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (projName.trim()) {
                    onCreateProject(workshop.id, projName.trim());
                    setProjName("");
                  }
                }}
                className="h-11 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Create
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
