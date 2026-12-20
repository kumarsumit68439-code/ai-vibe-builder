"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { ArrowLeft, Gamepad2, Globe, AppWindow, CheckCircle2, ExternalLink } from "lucide-react";
import type { Project, Workshop } from "@/lib/utils";

type Item = Project & { kind?: "website" | "game" | "app" };

function detectKind(p: Project): "website" | "game" | "app" {
  const n = (p.name || "").toLowerCase();
  const chat = (p.messages || []).map((m) => m.content).join(" ").toLowerCase();
  if (/game|snake|tetris|puzzle|play|score/.test(n + " " + chat)) return "game";
  if (/app|todo|dashboard|chat|login/.test(n + " " + chat)) return "app";
  return "website";
}

export default function AppsPage() {
  const { data: session } = useSession();
  const userKey =
    (session?.user as { id?: string } | undefined)?.id || session?.user?.email || null;
  const [projects, setProjects] = useState<Item[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [filter, setFilter] = useState<"all" | "website" | "game" | "app">("all");
  const [published, setPublished] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!userKey) return;
    try {
      const pr = localStorage.getItem(`vibe-projects:${userKey}`);
      const ws = localStorage.getItem(`vibe-workshops:${userKey}`);
      const pub = localStorage.getItem(`vibe-published:${userKey}`);
      if (pr) {
        const list: Project[] = JSON.parse(pr);
        setProjects(list.map((p) => ({ ...p, kind: detectKind(p) })));
      }
      if (ws) setWorkshops(JSON.parse(ws));
      if (pub) setPublished(JSON.parse(pub));
    } catch {}
  }, [userKey]);

  const filtered =
    filter === "all" ? projects : projects.filter((p) => p.kind === filter);

  const icons = { website: Globe, game: Gamepad2, app: AppWindow };

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-100">
      <header className="h-12 border-b border-zinc-800 flex items-center gap-3 px-4">
        <Link href="/" className="text-zinc-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-sm font-medium">My Websites · Apps · Games</h1>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="flex gap-2 text-xs">
          {(["all", "website", "game", "app"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full border capitalize ${
                filter === f
                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                  : "border-zinc-700 text-zinc-400"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="text-sm text-zinc-500 text-center py-12">
            Abhi koi project nahi. Home pe workshop → project banao.
          </p>
        )}

        <div className="space-y-2">
          {filtered.map((p) => {
            const Icon = icons[p.kind || "website"];
            const live = published[p.id];
            const ws = workshops.find((w) => w.id === p.workshopId);
            return (
              <div
                key={p.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-4 flex items-start gap-3"
              >
                <div className="p-2 rounded-lg bg-zinc-800 text-zinc-300">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm truncate">{p.name}</p>
                    <span className="text-[10px] uppercase text-zinc-500">{p.kind}</span>
                  </div>
                  {ws && <p className="text-[11px] text-zinc-500">Workshop: {ws.name}</p>}
                  <p className="text-[11px] text-zinc-600">
                    {p.files?.length || 0} files · {p.messages?.length || 0} messages
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Link
                      href={`/?open=${p.id}`}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30"
                    >
                      Open / Check
                    </Link>
                    {live ? (
                      <a
                        href={live}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-sky-600/20 text-sky-300 border border-sky-500/30 inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Live <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <Link
                        href={`/publish?id=${p.id}`}
                        className="text-[11px] px-2.5 py-1 rounded-lg border border-zinc-700 text-zinc-400"
                      >
                        Publish
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
