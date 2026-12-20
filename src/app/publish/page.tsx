"use client";

import { useEffect, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Rocket, CheckCircle2, Copy, ExternalLink } from "lucide-react";
import type { Project } from "@/lib/utils";

function PublishInner() {
  const { data: session } = useSession();
  const userKey =
    (session?.user as { id?: string } | undefined)?.id || session?.user?.email || null;
  const params = useSearchParams();
  const id = params.get("id");
  const [project, setProject] = useState<Project | null>(null);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userKey) return;
    try {
      const pr = localStorage.getItem(`vibe-projects:${userKey}`);
      if (pr) {
        const list: Project[] = JSON.parse(pr);
        const found = id ? list.find((p) => p.id === id) : list[0];
        if (found) setProject(found);
      }
      if (!id) {
        const one = localStorage.getItem(`vibe-project:${userKey}`);
        if (one) setProject(JSON.parse(one));
      }
    } catch {}
  }, [userKey, id]);

  const publish = async () => {
    if (!project || !userKey) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          name: project.name,
          files: project.files,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Publish failed");
      setUrl(data.url);
      try {
        const raw = localStorage.getItem(`vibe-published:${userKey}`);
        const map = raw ? JSON.parse(raw) : {};
        map[project.id] = data.url;
        localStorage.setItem(`vibe-published:${userKey}`, JSON.stringify(map));
      } catch {}
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-100">
      <header className="h-12 border-b border-zinc-800 flex items-center gap-3 px-4">
        <Link href="/apps" className="text-zinc-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-sm font-medium">Publish</h1>
      </header>

      <div className="max-w-md mx-auto p-6 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30">
            <Rocket className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-lg font-semibold">Publish live</h2>
          <p className="text-sm text-zinc-500">
            Generated code se real live page — simulation / dummy nahi.
          </p>
        </div>

        {project ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-1">
            <p className="font-medium text-sm">{project.name}</p>
            <p className="text-[11px] text-zinc-500">{project.files?.length || 0} files · ready</p>
          </div>
        ) : (
          <p className="text-sm text-zinc-500 text-center">
            Project select karo <Link href="/apps" className="text-emerald-400">Apps</Link> se.
          </p>
        )}

        {error && (
          <p className="text-sm text-red-400 border border-red-900/50 rounded-lg p-3">{error}</p>
        )}

        {url ? (
          <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-2 text-emerald-300 text-sm">
              <CheckCircle2 className="w-4 h-4" /> Live URL ready
            </div>
            <a href={url} target="_blank" rel="noreferrer" className="block text-sm text-sky-300 break-all underline">
              {url}
            </a>
            <div className="flex gap-2">
              <button type="button" onClick={() => navigator.clipboard.writeText(url)} className="flex-1 h-10 rounded-lg border border-zinc-700 text-xs flex items-center justify-center gap-1">
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
              <a href={url} target="_blank" rel="noreferrer" className="flex-1 h-10 rounded-lg bg-sky-600 text-white text-xs flex items-center justify-center gap-1">
                <ExternalLink className="w-3.5 h-3.5" /> Open live
              </a>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={!project || busy}
            onClick={publish}
            className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-medium text-sm flex items-center justify-center gap-2"
          >
            <Rocket className="w-4 h-4" />
            {busy ? "Publishing…" : "Publish now"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function PublishPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-zinc-950" />}>
      <PublishInner />
    </Suspense>
  );
}
