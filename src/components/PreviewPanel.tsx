"use client";

import { RefreshCw, Monitor } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import type { FileNode } from "@/lib/utils";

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
        f.path.endsWith("App.jsx") || f.path.endsWith(".html")) && f.content?.trim()
  );
}

function prepareComponentSource(raw: string): string {
  let src = raw
    .replace(/^import\s+.+?;?\s*$/gm, "")
    .replace(/^["']use client["'];?\s*$/gm, "")
    .replace(/export\s+default\s+function\s+\w+/g, "function App")
    .replace(/export\s+default\s+function/g, "function App")
    .replace(/export\s+default\s*\(/g, "const App = (")
    .replace(/export\s+default\s+/g, "const App = ")
    .replace(/export\s+(const|function|class|let|var)\s+/g, "$1 ")
    .replace(/:\s*React\.FC[^=]*=/g, " =")
    .replace(/\(\s*\{\s*([^}]*)\s*\}\s*:\s*\{[^}]*\}\s*\)/g, "({ $1 })")
    .replace(/:\s*string\b/g, "")
    .replace(/:\s*number\b/g, "")
    .replace(/:\s*boolean\b/g, "")
    .replace(/:\s*any\b/g, "")
    .replace(/interface\s+\w+\s*\{[^}]*\}/g, "")
    .replace(/type\s+\w+\s*=\s*[^;]+;/g, "")
    .trim();

  if (!/function\s+App|const\s+App\s*=/.test(src)) {
    const ret = src.match(/return\s*\(([\s\S]*)\)\s*;?\s*$/);
    if (ret) {
      src = `function App() {\n  return (${ret[1]});\n}`;
    } else if (src.includes("return")) {
      src = `function App() {\n  ${src}\n}`;
    } else if (src.trim().startsWith("<")) {
      src = `function App() {\n  return (${src});\n}`;
    } else {
      src = `function App() {\n  return (<div className="p-8 text-center text-zinc-600">Generated content</div>);\n}`;
    }
  }
  return src;
}

function buildPreviewHtml(files: FileNode[]): string {
  const page = findPageFile(files || []);
  if (!page?.content) {
    return emptyPreview("No generated page yet. Chat se app describe karo.");
  }

  if (
    page.path.endsWith(".html") ||
    page.content.trim().startsWith("<!DOCTYPE") ||
    page.content.trim().startsWith("<html")
  ) {
    let html = page.content;
    if (!html.includes("tailwind") && !html.includes("cdn.tailwindcss")) {
      if (html.includes("</head>")) {
        html = html.replace("</head>", '<script src="https://cdn.tailwindcss.com"></script></head>');
      } else {
        html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><script src="https://cdn.tailwindcss.com"></script></head><body>${html}</body></html>`;
      }
    }
    return html;
  }

  const cssFile = (files || []).find((f) => f.path.includes("globals.css") || f.path.endsWith(".css"));
  const extraCss = (cssFile?.content || "").replace(/@tailwind\s+\w+;\s*/g, "").replace(/@apply[^;]+;/g, "");
  const componentSrc = prepareComponentSource(page.content);

  // Base64 so special chars never break the script
  let b64 = "";
  try {
    if (typeof Buffer !== "undefined") {
      b64 = Buffer.from(componentSrc, "utf8").toString("base64");
    } else {
      b64 = btoa(unescape(encodeURIComponent(componentSrc)));
    }
  } catch {
    b64 = "";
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
    #__err {
      display: none; padding: 1.25rem; margin: 1rem; border-radius: 12px;
      color: #fecaca; background: #450a0a; border: 1px solid #7f1d1d;
      font-family: ui-monospace, monospace; font-size: 12px;
      white-space: pre-wrap; word-break: break-word;
    }
    ${extraCss}
  </style>
</head>
<body>
  <div id="__err"></div>
  <div id="root"></div>
  <script>
    function showErr(msg) {
      var err = document.getElementById("__err");
      err.style.display = "block";
      err.textContent = "Preview error: " + msg;
      console.error(msg);
    }
    window.onerror = function(msg) { showErr(String(msg)); };
  </script>
  <script type="text/babel" data-presets="react">
    try {
      var __src = atob("${b64}");
      eval(Babel.transform(__src, { presets: ["react"] }).code);
      var rootEl = document.getElementById("root");
      if (typeof App === "undefined") {
        throw new Error("No App component found. Export default a React component.");
      }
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

function emptyPreview(msg: string) {
  return `<!DOCTYPE html><html><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center p-8">
  <p class="text-center text-sm max-w-sm">${msg}</p>
</body></html>`;
}

export default function PreviewPanel({ files }: PreviewPanelProps) {
  const [key, setKey] = useState(0);
  const srcDoc = useMemo(() => buildPreviewHtml(files || []), [files, key]);

  useEffect(() => {
    setKey((k) => k + 1);
  }, [files]);

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <Monitor className="w-3.5 h-3.5" />
          <span>Live Preview</span>
        </div>
        <button
          onClick={() => setKey((k) => k + 1)}
          className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition"
          title="Refresh"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex-1 min-h-0 bg-zinc-100">
        <iframe
          key={key}
          title="preview"
          srcDoc={srcDoc}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
        />
      </div>
    </div>
  );
}
