"use client";

import { RefreshCw, Monitor, ExternalLink, Box } from "lucide-react";
import { useMemo, useState, useEffect, useCallback } from "react";
import type { FileNode } from "@/lib/utils";
import { cn } from "@/lib/utils";

export type PreviewMode = "sandbox" | "browser";

interface PreviewPanelProps {
  files: FileNode[];
}

function findPageFile(files: FileNode[]): FileNode | undefined {
  const prefs = [
    "preview.html", "app/page.tsx", "src/app/page.tsx", "page.tsx",
    "App.tsx", "src/App.tsx", "index.tsx", "index.jsx", "App.jsx",
  ];
  for (const p of prefs) {
    const f = files.find((x) => x.path === p || x.path.endsWith("/" + p));
    if (f?.content?.trim()) return f;
  }
  return files.find(
    (f) =>
      (f.path.endsWith("page.tsx") || f.path.endsWith("App.tsx") ||
        f.path.endsWith("App.jsx") || f.path.endsWith(".html")) && !!f.content?.trim()
  );
}

function prepareComponentSource(raw: string): string {
  let src = raw;
  src = src.replace(/^["']use client["'];?\s*/gim, "");
  src = src.replace(/^["']use strict["'];?\s*/gim, "");
  src = src.replace(/import\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s*\*\s*as\s+\w+\s+from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+\w+\s+from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+type\s+[\s\S]*?from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/^\s*import\s.+?;?\s*$/gm, "");
  src = src.replace(/const\s+\w+\s*=\s*require\s*\([^)]*\)\s*;?/g, "");
  src = src.replace(/require\s*\([^)]*\)\s*;?/g, "");
  src = src.replace(/export\s+default\s+function\s+\w+/g, "function App");
  src = src.replace(/export\s+default\s+function/g, "function App");
  src = src.replace(/export\s+default\s*\(/g, "const App = (");
  src = src.replace(/export\s+default\s+async\s+function\s+\w+/g, "async function App");
  src = src.replace(/export\s+default\s+/g, "const App = ");
  src = src.replace(/export\s+(const|function|class|let|var|async\s+function)\s+/g, "$1 ");
  src = src.replace(/export\s*\{[^}]*\}\s*;?/g, "");
  src = src.replace(/:\s*React\.FC[^=]*=/g, " =");
  src = src.replace(/\(\s*\{\s*([^}]*)\s*\}\s*:\s*\{[^}]*\}\s*\)/g, "({ $1 })");
  src = src.replace(/:\s*string\b/g, "");
  src = src.replace(/:\s*number\b/g, "");
  src = src.replace(/:\s*boolean\b/g, "");
  src = src.replace(/:\s*any\b/g, "");
  src = src.replace(/interface\s+\w+\s*\{[^}]*\}/g, "");
  src = src.replace(/type\s+\w+\s*=\s*[^;]+;/g, "");
  src = src.trim();
  if (!/function\s+App|const\s+App\s*=|class\s+App\b/.test(src)) {
    const ret = src.match(/return\s*\(([\s\S]*)\)\s*;?\s*$/);
    if (ret) src = `function App() {\n  return (${ret[1]});\n}`;
    else if (/\breturn\b/.test(src)) src = `function App() {\n  ${src}\n}`;
    else if (src.trim().startsWith("<")) src = `function App() {\n  return (${src});\n}`;
    else src = `function App() {\n  return (<div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-300 p-8"><p>Generated content</p></div>);\n}`;
  }
  src = src.split("\n").filter((line) => !/^\s*import\s/.test(line)).join("\n");
  return src;
}

function emptyPreview(msg: string) {
  return `<!DOCTYPE html><html><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center p-8">
  <p class="text-center text-sm max-w-sm">${msg.replace(/</g, "<")}</p>
</body></html>`;
}

function buildPreviewHtml(files: FileNode[]): string {
  const page = findPageFile(files || []);
  if (!page?.content) return emptyPreview("No generated page yet. Chat se app describe karo.");

  if (page.path.endsWith(".html") || page.content.trim().startsWith("<!DOCTYPE") || page.content.trim().startsWith("<html")) {
    let html = page.content;
    if (!html.includes("tailwind") && !html.includes("cdn.tailwindcss")) {
      if (html.includes("</head>")) html = html.replace("</head>", '<script src="https://cdn.tailwindcss.com"></script></head>');
      else html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><script src="https://cdn.tailwindcss.com"></script></head><body>${html}</body></html>`;
    }
    return html;
  }

  const cssFile = (files || []).find((f) => f.path.includes("globals.css") || f.path.endsWith(".css"));
  const extraCss = (cssFile?.content || "").replace(/@tailwind\s+\w+;\s*/g, "").replace(/@apply[^;]+;/g, "");
  const componentSrc = prepareComponentSource(page.content);

  let b64 = "";
  try {
    if (typeof Buffer !== "undefined") b64 = Buffer.from(componentSrc, "utf8").toString("base64");
    else b64 = btoa(unescape(encodeURIComponent(componentSrc)));
  } catch {
    return emptyPreview("Failed to encode preview source.");
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <script src="https://cdn.tailwindcss.com"></script>
  <script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.development.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; min-height: 100%; background: #fafafa; }
    body { font-family: system-ui, -apple-system, sans-serif; }
    #root { min-height: 100vh; }
    #__err { display: none; padding: 1.25rem; margin: 1rem; border-radius: 12px; color: #fecaca; background: #450a0a; border: 1px solid #7f1d1d; font-family: ui-monospace, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; }
    ${extraCss}
  </style>
</head>
<body>
  <div id="__err"></div>
  <div id="root"></div>
  <script>
    window.onerror = function(msg) {
      var err = document.getElementById("__err");
      err.style.display = "block";
      err.textContent = "Preview error: " + msg;
    };
  </script>
  <script type="text/babel" data-presets="react">
    try {
      var __src = decodeURIComponent(escape(atob("${b64}")));
      __src = __src.split("\\n").filter(function(l) { return !/^\\s*import\\s/.test(l); }).join("\\n");
      var __out = Babel.transform(__src, { presets: ["react"] }).code;
      eval(__out);
      var rootEl = document.getElementById("root");
      if (typeof App === "undefined") throw new Error("No App component found.");
      var root = ReactDOM.createRoot(rootEl);
      root.render(React.createElement(App));
    } catch (e) {
      var err = document.getElementById("__err");
      err.style.display = "block";
      err.textContent = "Preview error: " + (e && e.message ? e.message : String(e));
      console.error(e);
    }
  </script>
</body>
</html>`;
}

export default function PreviewPanel({ files }: PreviewPanelProps) {
  const [key, setKey] = useState(0);
  const [mode, setMode] = useState<PreviewMode>("sandbox");
  const srcDoc = useMemo(() => buildPreviewHtml(files || []), [files, key]);

  useEffect(() => { setKey((k) => k + 1); }, [files]);

  const openInBrowser = useCallback(() => {
    const html = buildPreviewHtml(files || []);
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, [files]);

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800 shrink-0 gap-2">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <Monitor className="w-3.5 h-3.5" />
          <span>Live Preview</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="flex rounded-lg border border-zinc-700 overflow-hidden text-[11px]">
            <button type="button" onClick={() => setMode("sandbox")} className={cn("flex items-center gap-1 px-2.5 py-1 transition", mode === "sandbox" ? "bg-emerald-600/20 text-emerald-300" : "text-zinc-400 hover:bg-zinc-800")} title="Sandbox iframe">
              <Box className="w-3 h-3" /> Sandbox
            </button>
            <button type="button" onClick={() => { setMode("browser"); openInBrowser(); }} className={cn("flex items-center gap-1 px-2.5 py-1 transition border-l border-zinc-700", mode === "browser" ? "bg-sky-600/20 text-sky-300" : "text-zinc-400 hover:bg-zinc-800")} title="Open same code in new tab">
              <ExternalLink className="w-3 h-3" /> Browser
            </button>
          </div>
          <button onClick={() => setKey((k) => k + 1)} className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200" title="Refresh">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 bg-zinc-100 relative">
        {mode === "sandbox" ? (
          <iframe key={key} title="preview-sandbox" srcDoc={srcDoc} className="w-full h-full border-0" sandbox="allow-scripts allow-same-origin allow-forms allow-modals" />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 bg-zinc-950 text-zinc-400 p-6">
            <ExternalLink className="w-8 h-8 text-sky-400" />
            <p className="text-sm text-center max-w-xs">Same generated code opened in a new browser tab.</p>
            <button type="button" onClick={openInBrowser} className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm">Open again</button>
            <button type="button" onClick={() => setMode("sandbox")} className="text-xs text-zinc-500 hover:text-zinc-300">Back to Sandbox</button>
          </div>
        )}
      </div>
    </div>
  );
}
