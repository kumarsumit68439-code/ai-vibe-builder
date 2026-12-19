"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import { Message, cn } from "@/lib/utils";
import { PROVIDERS, MODELS, getProviderMeta, type AIProvider } from "@/lib/ai-models";

interface ChatPanelProps {
  messages: Message[];
  onSend: (text: string) => Promise<void>;
  isGenerating: boolean;
  creditsRemaining?: number;
  creditsUsed?: number;
  dailyLimit?: number;
  provider?: AIProvider;
  model?: string;
  onProviderChange?: (p: AIProvider) => void;
  onModelChange?: (m: string) => void;
  activeSkillName?: string | null;
  backendType?: string;
  activityLabel?: string | null;
}

export default function ChatPanel({
  messages,
  onSend,
  isGenerating,
  creditsRemaining = 5,
  creditsUsed = 0,
  dailyLimit = 5,
  provider = "free",
  model = "free/glm-5.3-flash",
  onProviderChange,
  onModelChange,
  activeSkillName,
  backendType,
  activityLabel,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const models = MODELS[provider] || MODELS.free || MODELS.hub;
  const meta = getProviderMeta(provider);
  const currentModel = models.find((m) => m.id === model) || models[0];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isGenerating]);

  useEffect(() => {
    const list = MODELS[provider] || MODELS.free || MODELS.hub;
    if (!list.some((m) => m.id === model) && list[0]) {
      onModelChange?.(list[0].id);
    }
  }, [provider, model, onModelChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating) return;
    const text = input.trim();
    setInput("");
    await onSend(text);
  };

  return (
    <div className="flex flex-col h-full bg-[#0f0f11] border-r border-zinc-800">
      <div className="px-3 py-2.5 border-b border-zinc-800 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg leading-none shrink-0" title={meta.label}>
              {meta.icon}
            </span>
            <span className="text-sm font-medium text-zinc-100 truncate">Chat</span>
          </div>
          <span className="text-[11px] text-zinc-400 tabular-nums shrink-0">
            <span className="text-emerald-400 font-medium">{creditsRemaining}</span>
            <span className="text-zinc-500">/{dailyLimit}</span>
            <span className="text-zinc-600"> · {creditsUsed} used</span>
          </span>
        </div>

        {(activeSkillName || (backendType && backendType !== "none") || activityLabel) && (
          <div className="flex flex-wrap gap-1.5">
            {activityLabel && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 animate-pulse">
                {activityLabel}
              </span>
            )}
            {activeSkillName && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30">
                Skill: {activeSkillName}
              </span>
            )}
            {backendType && backendType !== "none" && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Backend: {backendType}
              </span>
            )}
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wide text-zinc-500 font-medium">
            AI Provider
          </label>
          <select
            value={provider}
            onChange={(e) => {
              const p = e.target.value as AIProvider;
              onProviderChange?.(p);
              const list = MODELS[p] || MODELS.free || MODELS.hub;
              if (list[0]) onModelChange?.(list[0].id);
            }}
            className="w-full h-9 rounded-lg bg-zinc-900 border border-zinc-600 text-sm text-zinc-100 px-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            style={{ colorScheme: "dark" }}
          >
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.icon} {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wide text-zinc-500 font-medium">
            Model {currentModel?.free ? "· Free" : ""}
          </label>
          <select
            value={model}
            onChange={(e) => onModelChange?.(e.target.value)}
            className="w-full h-9 rounded-lg bg-zinc-900 border border-zinc-600 text-sm text-zinc-100 px-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            style={{ colorScheme: "dark" }}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.free ? "🆓 " : ""}{m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700">
            <span style={{ color: meta.color }}>{meta.icon}</span>
            <span className="text-zinc-300">{meta.label}</span>
          </span>
          <span className="text-zinc-600">→</span>
          <span className="truncate text-zinc-300">
            {currentModel?.free ? "🆓 " : ""}{currentModel?.label || model}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-zinc-500 text-sm mt-10 space-y-2">
            <p>Describe the app you want to build.</p>
            <p className="text-[11px] text-zinc-600">
              {PROVIDERS.length} providers · {models.length} models available
            </p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                msg.role === "user"
                  ? "bg-emerald-600/20 text-emerald-100 border border-emerald-700/40"
                  : "bg-zinc-800/80 text-zinc-200 border border-zinc-700/50"
              )}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {isGenerating && (
          <div className="flex justify-start">
            <div className="bg-zinc-800/80 border border-zinc-700/50 rounded-2xl px-4 py-2.5 flex items-center gap-2 text-sm text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              Generating…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-zinc-800 shrink-0">
        <div className="flex gap-2 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Describe your app…"
            rows={1}
            disabled={isGenerating}
            className="flex-1 min-h-[40px] max-h-28 resize-none rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-zinc-100 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 placeholder:text-zinc-600"
          />
          <button
            type="submit"
            disabled={!input.trim() || isGenerating}
            className="h-10 w-10 shrink-0 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-white"
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </form>
    </div>
  );
}
