"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Sparkles } from "lucide-react";
import { Message, cn } from "@/lib/utils";
import { PROVIDERS, MODELS, type AIProvider } from "@/lib/ai-models";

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
  provider = "hub",
  model = "gemini-3.8-flash",
  onProviderChange,
  onModelChange,
  activeSkillName,
  backendType,
  activityLabel,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const models = MODELS[provider] || MODELS.hub;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isGenerating]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating) return;
    const text = input.trim();
    setInput("");
    await onSend(text);
  };

  return (
    <div className="flex flex-col h-full bg-[#0f0f11] border-r border-zinc-800">
      <div className="px-3 py-2 border-b border-zinc-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-medium text-zinc-200">Chat</span>
          </div>
          <span className="text-[11px] text-zinc-400 tabular-nums">
            <span className="text-emerald-400">{creditsRemaining}</span>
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
        <div className="flex gap-2">
          <select
            value={provider}
            onChange={(e) => {
              const p = e.target.value as AIProvider;
              onProviderChange?.(p);
              const list = MODELS[p] || MODELS.hub;
              onModelChange?.(list[0].id);
            }}
            className="flex-1 h-8 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 px-2 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 max-w-[45%]"
          >
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <select
            value={model}
            onChange={(e) => onModelChange?.(e.target.value)}
            className="flex-1 h-8 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 px-2 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-zinc-500 text-sm mt-12">
            <p>Describe the app you want to build.</p>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}
          >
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
            <div className="bg-zinc-800/80 border border-zinc-700/50 rounded-2xl px-4 py-3 flex items-center gap-2 text-sm text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin" /> Building...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-zinc-800">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Describe changes..."
            rows={2}
            className="w-full resize-none rounded-xl bg-zinc-900 border border-zinc-700 px-4 py-3 pr-12 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            disabled={isGenerating || creditsRemaining <= 0}
          />
          <button
            type="submit"
            disabled={!input.trim() || isGenerating || creditsRemaining <= 0}
            className="absolute right-3 bottom-3 p-1.5 rounded-lg bg-emerald-600 text-white disabled:opacity-40 hover:bg-emerald-500 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
