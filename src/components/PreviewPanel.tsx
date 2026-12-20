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
  const prefs = ["preview.html", "app/page.tsx", "src/app/page.tsx", "page.tsx", "App.tsx", "src/App.tsx", "index.tsx", "index.jsx", "App.jsx"];
  for (const p of prefs) {
    const f = files.find((x) => x.path === p || x.path.endsWith("/" + p));
    if (f?.content?.trim()) return f;
  }
  return files.find(
    (f) =>
      (f.path.endsWith("page.tsx") || f.path.endsWith("App.tsx") || f.path.endsWith("App.jsx") || f.path.endsWith(".html")) &&
      !!f.content?.trim()
  );
}

/** Strip ALL imports so Babel never sees module syntax */
function prepareComponentSource(raw: string): string {
  let src = String(raw || "");
  src = src.replace(/^\uFEFF/, "");
  src = src.replace(/^["']use client["'];?\s*/gim, "");
  src = src.replace(/^["']use strict["'];?\s*/gim, "");
  // Multi-line and single-line imports
  src = src.replace(/import\s*type\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s*type\s+\w+\s+from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s*\*\s*as\s+\w+\s+from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+\w+\s*,\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+\w+\s+from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+["'][^"']+["']\s*;?/g, "");
  src = src.replace(/^\s*import\b.*$/gm, "");
  src = src.replace(/const\s+\w+\s*=\s*require\s*\([^)]*\)\s*;?/g, "");
  src = src.replace(/require\s*\([^)]*\)\s*;?/g, "");
  // exports → App
  src = src.replace(/export\s+default\s+async\s+function\s+\w+/g, "async function App");
  src = src.replace(/export\s+default\s+function\s+\w+/g, "function App");
  src = src.replace(/export\s+default\s+function\b/g, "function App");
  src = src.replace(/export\s+default\s+class\s+\w+/g, "class App");
  src = src.replace(/export\s+default\s+([A-Za-z_$][\w$]*)\s*;?/g, (_m, name) =>
    name === "App" ? "" : `const App = ${name};\n`
  );
  src = src.replace(/export\s+default\s*\(/g, "const App = (");
  src = src.replace(/export\s+default\s+/g, "const App = ");
  src = src.replace(/export\s+(const|function|class|let|var|async\s+function)\s+/g, "$1 ");
  src = src.replace(/export\s*\{[^}]*\}\s*;?/g, "");
  // TS
  src = src.replace(/:\s*React\.FC(?:<[^>]*>)?\s*=/g, " =");
  src = src.replace(/\(\s*\{\s*([^}]*)\s*\}\s*:\s*\{[^}]*\}\s*\)/g, "({ $1 })");
  src = src.replace(/:\s*string\b/g, "");
  src = src.replace(/:\s*number\b/g, "");
  src = src.replace(/:\s*boolean\b/g, "");
  src = src.replace(/:\s*any\b/g, "");
  src = src.replace(/interface\s+\w+\s*\{[\s\S]*?\n\}/g, "");
  src = src.replace(/type\s+\w+\s*=\s*[^;]+;/g, "");
  src = src
    .split("\n")
    .filter((line) => !/^\s*import\b/.test(line))
    .join("\n")
    .trim();
  if (!/\bfunction\s+App\b|\bconst\s+App\s*=|\bclass\s+App\b/.test(src)) {
    if (src.trim().startsWith("<")) src = `function App() {\n  return (${src});\n}`;
    else if (/\breturn\b/.test(src)) src = `function App() {\n  ${src}\n}`;
    else
      src = `function App() {\n  return (<div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-300 p-8"><p>Generated content</p></div>);\n}`;
  }
  // Bare hooks need React global destructure
  if (
    /\b(useState|useEffect|useMemo|useCallback|useRef)\s*\(/.test(src) &&
    !/\bReact\.(useState|useEffect)/.test(src)
  ) {
    src =
      "const { useState, useEffect, useMemo, useCallback, useRef } = React;\n" + src;
  }
  return src;
}

function emptyPreview(msg: string) {
  const safe = msg.replace(/</g, "<");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><script src="https://cdn.tailwindcss.com"></script></head><body class="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center p-8"><p class="text-center text-sm">${safe}</p></body></html>`;
}

function buildPreviewHtml(files: FileNode[]): string {
  const page = findPageFile(files || []);
  if (!page?.content) return emptyPreview("No generated page yet. Chat se app describe karo.");
  if (page.path.endsWith(".html") || page.content.trim().startsWith("<!DOCTYPE") || page.content.trim().startsWith("<html")) {
    let html = page.content;
    if (!html.includes("tailwind") && !html.includes("cdn.tailwindcss")) {
      html = html.includes("</head>")
        ? html.replace("</head>", '<script src="https://cdn.tailwindcss.com"></script></head>')
        : `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"></script></head><body>${html}</body></html>`;
    }
    return html;
  }
  const componentSrc = prepareComponentSource(page.content);
  let b64 = "";
  try {
    b64 =
      typeof Buffer !== "undefined"
        ? Buffer.from(componentSrc, "utf8").toString("base64")
        : btoa(unescape(encodeURIComponent(componentSrc)));
  } catch {
    return emptyPreview("Failed to encode preview.");
  }
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<script src="https://cdn.tailwindcss.com"></script>
<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.development.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js"></script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
<style>*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#fafafa}#root{min-height:100vh}#__err{display:none;padding:1rem;margin:1rem;border-radius:12px;color:#fecaca;background:#450a0a;font-family:monospace;font-size:12px;white-space:pre-wrap}</style>
</head><body>
<div id="__err"></div><div id="root"></div>
<script>window.onerror=function(m){var e=document.getElementById("__err");e.style.display="block";e.textContent="Preview error: "+m;};</script>
<script type="text/babel" data-presets="react">
try{
  var __src=decodeURIComponent(escape(atob("${b64}")));
  __src=__src.split("\\n").filter(function(l){return !/^\\s*import\\b/.test(l);}).join("\\n");
  if(/\\bimport\\s/.test(__src)) throw new Error("Import still present — open Code tab and remove import lines");
  eval(Babel.transform(__src,{presets:["react"]}).code);
  if(typeof App==="undefined") throw new Error("No App component");
  ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));
}catch(e){
  var err=document.getElementById("__err");err.style.display="block";
  err.textContent="Preview error: "+(e&&e.message?e.message:String(e));
}
</script>
</body></html>`;
}

export default function PreviewPanel({ files }: PreviewPanelProps) {
  const [key, setKey] = useState(0);
  const [mode, setMode] = useState<PreviewMode>("sandbox");
  const srcDoc = useMemo(() => buildPreviewHtml(files || []), [files, key]);
  useEffect(() => { setKey((k) => k + 1); }, [files]);
  const openInBrowser = useCallback(() => {
    const html = buildPreviewHtml(files || []);
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, [files]);
  return (
    <div className="flex flex-col h-full bg-zinc-950">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800 shrink-0 gap-2">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <Monitor className="w-3.5 h-3.5" /><span>Live Preview</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="flex rounded-lg border border-zinc-700 overflow-hidden text-[11px]">
            <button type="button" onClick={() => setMode("sandbox")} className={cn("flex items-center gap-1 px-2.5 py-1", mode === "sandbox" ? "bg-emerald-600/20 text-emerald-300" : "text-zinc-400 hover:bg-zinc-800")}>
              <Box className="w-3 h-3" /> Sandbox
            </button>
            <button type="button" onClick={() => { setMode("browser"); openInBrowser(); }} className={cn("flex items-center gap-1 px-2.5 py-1 border-l border-zinc-700", mode === "browser" ? "bg-sky-600/20 text-sky-300" : "text-zinc-400 hover:bg-zinc-800")}>
              <ExternalLink className="w-3 h-3" /> Browser
            </button>
          </div>
          <button onClick={() => setKey((k) => k + 1)} className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400" title="Refresh">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 bg-zinc-100">
        {mode === "sandbox" ? (
          <iframe key={key} title="preview-sandbox" srcDoc={srcDoc} className="w-full h-full border-0" sandbox="allow-scripts allow-same-origin allow-forms allow-modals" />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 bg-zinc-950 text-zinc-400 p-6">
            <ExternalLink className="w-8 h-8 text-sky-400" />
            <p className="text-sm text-center">Same code opened in new browser tab.</p>
            <button type="button" onClick={openInBrowser} className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm">Open again</button>
            <button type="button" onClick={() => setMode("sandbox")} className="text-xs text-zinc-500">Back to Sandbox</button>
          </div>
        )}
      </div>
    </div>
  );
}
