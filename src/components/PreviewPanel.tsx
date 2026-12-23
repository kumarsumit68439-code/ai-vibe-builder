"use client";

import { RefreshCw, Monitor, ExternalLink, Box } from "lucide-react";
import { useMemo, useState, useEffect, useCallback } from "react";
import type { FileNode } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { buildRunnableHtml } from "@/lib/preview-sanitize";

export type PreviewMode = "sandbox" | "browser";

interface PreviewPanelProps {
  files: FileNode[];
}

function findPageFile(files: FileNode[]): FileNode | undefined {
  const prefs = [
    "preview.html",
    "app/page.tsx",
    "src/app/page.tsx",
    "page.tsx",
    "App.tsx",
    "src/App.tsx",
    "index.tsx",
    "index.jsx",
    "App.jsx",
  ];
  for (const p of prefs) {
    const f = files.find((x) => x.path === p || x.path.endsWith("/" + p));
    if (f?.content?.trim()) return f;
  }
  return files.find(
    (f) =>
      (f.path.endsWith("page.tsx") ||
        f.path.endsWith("App.tsx") ||
        f.path.endsWith("App.jsx") ||
        f.path.endsWith(".html")) &&
      !!f.content?.trim()
  );
}

function buildPreviewHtml(files: FileNode[]): string {
  const page = findPageFile(files || []);
  if (!page?.content) {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/><script src="https://cdn.tailwindcss.com"></script></head>
<body class="min-h-screen bg-zinc-950 text-zinc-300 flex items-center justify-center p-8">
<div class="text-center space-y-2">
<p class="text-lg text-white font-medium">No page yet</p>
<p class="text-sm text-zinc-500">Chat me app / game / website describe karo — generate ke baad yahan live dikhega.</p>
</div></body></html>`;
  }
  if (
    page.path.endsWith(".html") ||
    page.content.trim().startsWith("<!DOCTYPE") ||
    page.content.trim().startsWith("<html")
  ) {
    let html = page.content;
    if (!html.includes("cdn.tailwindcss")) {
      html = html.includes("</head>")
        ? html.replace("</head>", '<script src="https://cdn.tailwindcss.com"></script></head>')
        : `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"></script></head><body>${html}</body></html>`;
    }
    return html;
  }
  const cssFile = (files || []).find(
    (f) => f.path.includes("globals.css") || f.path.endsWith(".css")
  );
  const extraCss = (cssFile?.content || "")
    .replace(/@tailwind\s+\w+;\s*/g, "")
    .replace(/@apply[^;]+;/g, "");
  return buildRunnableHtml(page.content, extraCss);
}

export default function PreviewPanel({ files }: PreviewPanelProps) {
  const [key, setKey] = useState(0);
  const [mode, setMode] = useState<PreviewMode>("sandbox");
  const page = useMemo(() => findPageFile(files || []), [files]);
  const srcDoc = useMemo(() => buildPreviewHtml(files || []), [files, key]);

  useEffect(() => {
    setKey((k) => k + 1);
  }, [files]);

  const openInBrowser = useCallback(() => {
    const html = buildPreviewHtml(files || []);
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, [files]);

  return (
    <div className="flex flex-col h-full bg-zinc-950 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800 shrink-0 gap-2">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400 min-w-0">
          <Monitor className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{page?.path || "Live Preview"}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <div className="flex rounded-lg border border-zinc-700 overflow-hidden text-[11px]">
            <button
              type="button"
              onClick={() => setMode("sandbox")}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1",
                mode === "sandbox" ? "bg-emerald-600/20 text-emerald-300" : "text-zinc-400 hover:bg-zinc-800"
              )}
            >
              <Box className="w-3 h-3" /> Sandbox
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("browser");
                openInBrowser();
              }}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 border-l border-zinc-700",
                mode === "browser" ? "bg-sky-600/20 text-sky-300" : "text-zinc-400 hover:bg-zinc-800"
              )}
            >
              <ExternalLink className="w-3 h-3" /> Browser
            </button>
          </div>
          <button
            onClick={() => setKey((k) => k + 1)}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 bg-zinc-950 overflow-hidden">
        {mode === "sandbox" ? (
          <iframe
            key={key}
            title="preview-sandbox"
            srcDoc={srcDoc}
            className="w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 bg-zinc-950 text-zinc-400 p-6 overflow-y-auto">
            <ExternalLink className="w-8 h-8 text-sky-400" />
            <p className="text-sm text-center">Same generated code opened in a new browser tab.</p>
            <button
              type="button"
              onClick={openInBrowser}
              className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm"
            >
              Open again
            </button>
            <button type="button" onClick={() => setMode("sandbox")} className="text-xs text-zinc-500">
              Back to Sandbox
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
