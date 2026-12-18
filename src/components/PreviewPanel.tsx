"use client";

import { RefreshCw } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import type { FileNode } from "@/lib/utils";

interface PreviewPanelProps {
  files: FileNode[];
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPreviewHtml(files: FileNode[]): string {
  const previewHtml = files.find((f) => f.path === "preview.html" || f.path.endsWith("/preview.html"));
  if (previewHtml?.content) return previewHtml.content;

  const page = files.find(
    (f) =>
      f.path === "app/page.tsx" ||
      f.path === "src/app/page.tsx" ||
      f.path === "page.tsx" ||
      f.path.endsWith("/page.tsx")
  );
  const css = files.find((f) => f.path.includes("globals.css") || f.path.endsWith(".css"));

  let bodyHint = "";
  if (page?.content) {
    const m = page.content.match(/return\s*\(([\s\S]*?)\);\s*\}/);
    if (m) bodyHint = m[1].trim();
    else bodyHint = "<!-- See Code tab for full React source -->";
  }

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<script src="https://cdn.tailwindcss.com"></script>
<style>
  body { margin:0; font-family: system-ui,sans-serif; background:#09090b; color:#fafafa; min-height:100vh; }
  ${(css?.content || "").replace(/@tailwind[^;]+;/g, "")}
</style>
</head>
<body>
<div id="root" style="padding:1.5rem;">
  <div style="max-width:40rem;margin:0 auto;">
    <p style="color:#a1a1aa;font-size:0.85rem;margin-bottom:1rem;">Live sandbox preview</p>
    <div style="border:1px solid #27272a;border-radius:12px;padding:1.25rem;background:#111113;">
      <pre style="white-space:pre-wrap;font-size:12px;color:#d4d4d8;margin:0;font-family:ui-monospace,monospace;">${escapeHtml(bodyHint.slice(0, 4000))}</pre>
    </div>
  </div>
</div>
</body>
</html>`;
}

export default function PreviewPanel({ files }: PreviewPanelProps) {
  const [key, setKey] = useState(0);
  const srcDoc = useMemo(() => buildPreviewHtml(files || []), [files, key]);

  useEffect(() => {
    setKey((k) => k + 1);
  }, [files]);

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
        <span className="text-xs text-zinc-400">Preview</span>
        <button
          onClick={() => setKey((k) => k + 1)}
          className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition"
          title="Refresh"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex-1 bg-white min-h-0">
        <iframe
          key={key}
          title="preview"
          srcDoc={srcDoc}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms"
        />
      </div>
    </div>
  );
}
