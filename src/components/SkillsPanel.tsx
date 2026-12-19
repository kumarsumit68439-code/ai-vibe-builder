"use client";

import { useState } from "react";
import { X, Plus, Sparkles, Trash2, Check, Wand2 } from "lucide-react";
import { Skill, cn } from "@/lib/utils";
import { v4 as uuidv4 } from "uuid";

interface SkillsPanelProps {
  skills: Skill[];
  activeSkillId: string | null;
  onChange: (skills: Skill[]) => void;
  onSelect: (id: string | null) => void;
  onClose: () => void;
  onCreateWithAI?: (name: string, goal: string) => Promise<string>;
}

export default function SkillsPanel({
  skills,
  activeSkillId,
  onChange,
  onSelect,
  onClose,
  onCreateWithAI,
}: SkillsPanelProps) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"list" | "create">("list");

  const createManual = () => {
    if (!name.trim() || !goal.trim()) {
      setError("Name and instructions required");
      return;
    }
    const skill: Skill = {
      id: uuidv4(),
      name: name.trim(),
      description: goal.trim().slice(0, 120),
      instructions: goal.trim(),
      createdAt: Date.now(),
    };
    onChange([skill, ...skills]);
    onSelect(skill.id);
    setName("");
    setGoal("");
    setMode("list");
    setError("");
  };

  const createWithAI = async () => {
    if (!name.trim() || !goal.trim()) {
      setError("Name and goal required");
      return;
    }
    if (!onCreateWithAI) {
      createManual();
      return;
    }
    setCreating(true);
    setError("");
    try {
      const instructions = await onCreateWithAI(name.trim(), goal.trim());
      const skill: Skill = {
        id: uuidv4(),
        name: name.trim(),
        description: goal.trim().slice(0, 120),
        instructions: instructions || goal.trim(),
        createdAt: Date.now(),
      };
      onChange([skill, ...skills]);
      onSelect(skill.id);
      setName("");
      setGoal("");
      setMode("list");
    } catch {
      setError("Could not create skill");
    } finally {
      setCreating(false);
    }
  };

  const remove = (id: string) => {
    onChange(skills.filter((s) => s.id !== id));
    if (activeSkillId === id) onSelect(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-emerald-400" />
            <span className="font-medium text-zinc-100">Skills</span>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-zinc-800 text-zinc-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2 px-5 pt-4">
          <button
            onClick={() => setMode("list")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs",
              mode === "list" ? "bg-zinc-800 text-white" : "text-zinc-400"
            )}
          >
            My skills
          </button>
          <button
            onClick={() => setMode("create")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs flex items-center gap-1",
              mode === "create" ? "bg-zinc-800 text-white" : "text-zinc-400"
            )}
          >
            <Plus className="w-3 h-3" /> Create
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {mode === "list" && (
            <>
              <button
                onClick={() => onSelect(null)}
                className={cn(
                  "w-full text-left px-3 py-2.5 rounded-xl border text-sm",
                  !activeSkillId
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                    : "border-zinc-700 text-zinc-400"
                )}
              >
                No skill (default)
              </button>
              {skills.length === 0 && (
                <p className="text-xs text-zinc-500 text-center py-6">
                  No skills yet. Create one to specialize the AI.
                </p>
              )}
              {skills.map((s) => (
                <div
                  key={s.id}
                  className={cn(
                    "rounded-xl border px-3 py-2.5",
                    activeSkillId === s.id
                      ? "border-emerald-500/50 bg-emerald-500/10"
                      : "border-zinc-700"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button className="text-left flex-1 min-w-0" onClick={() => onSelect(s.id)}>
                      <div className="text-sm font-medium text-zinc-100 flex items-center gap-1.5">
                        {activeSkillId === s.id && (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        {s.name}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{s.description}</p>
                    </button>
                    <button
                      onClick={() => remove(s.id)}
                      className="p-1.5 rounded text-zinc-500 hover:text-red-400 hover:bg-zinc-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}

          {mode === "create" && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Skill name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Landing page designer"
                  className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">What should this skill do?</label>
                <textarea
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  rows={4}
                  placeholder="e.g. Always build modern marketing landing pages with hero, features, pricing, CTA."
                  className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 resize-none"
                />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <div className="flex gap-2">
                <button
                  onClick={createManual}
                  disabled={creating}
                  className="flex-1 h-11 rounded-xl border border-zinc-600 text-sm text-zinc-200 hover:bg-zinc-800"
                >
                  Save skill
                </button>
                <button
                  onClick={createWithAI}
                  disabled={creating}
                  className="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {creating ? "Creating..." : "Create with AI"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
