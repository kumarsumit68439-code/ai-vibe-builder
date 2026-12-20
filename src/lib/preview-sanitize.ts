/** Nuclear multi-pass import strip + runnable HTML for Babel sandbox */
export function sanitizeForPreview(raw: string): string {
  let src = String(raw ?? "");
  src = src.replace(/^\uFEFF/, "");
  src = src.replace(/^["']use client["'];?\s*/gim, "");
  src = src.replace(/^["']use strict["'];?\s*/gim, "");

  for (let i = 0; i < 20; i++) {
    const before = src;
    src = src.replace(/import\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*\*\s*as\s+\w+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s+type\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s+type\s+[\w\s,]+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s+\w+\s*,\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s+\w+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import[\s\S]*?from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/^\s*import\b[^\n]*$/gm, "");
    src = src.replace(/const\s+\w+\s*=\s*require\s*\([^)]*\)\s*;?/g, "");
    src = src.replace(/require\s*\([^)]*\)\s*;?/g, "");
    if (src === before) break;
  }

  src = src
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      if (t.startsWith("import ") || t.startsWith("import{") || t.startsWith("import'")) return false;
      if (/^import\b/.test(t)) return false;
      return true;
    })
    .join("\n");

  src = src.replace(/export\s+default\s+async\s+function\s+\w+/g, "async function App");
  src = src.replace(/export\s+default\s+function\s+\w+/g, "function App");
  src = src.replace(/export\s+default\s+function\b/g, "function App");
  src = src.replace(/export\s+default\s+class\s+\w+/g, "class App");
  src = src.replace(/export\s+default\s+([A-Za-z_$][\w$]*)\s*;?/g, (_m, name) =>
    name === "App" ? "" : "const App = " + name + ";\n"
  );
  src = src.replace(/export\s+default\s*\(/g, "const App = (");
  src = src.replace(/export\s+default\s+/g, "const App = ");
  src = src.replace(/export\s+(const|function|class|let|var|async\s+function)\s+/g, "$1 ");
  src = src.replace(/export\s*\{[^}]*\}\s*;?/g, "");

  src = src.replace(/:\s*React\.FC(?:<[^>]*>)?\s*=/g, " =");
  src = src.replace(/\(\s*\{\s*([^}]*)\s*\}\s*:\s*\{[^}]*\}\s*\)/g, "({ $1 })");
  src = src.replace(/:\s*string\b/g, "");
  src = src.replace(/:\s*number\b/g, "");
  src = src.replace(/:\s*boolean\b/g, "");
  src = src.replace(/:\s*any\b/g, "");
  src = src.replace(/interface\s+\w+\s*\{[\s\S]*?\n\}/g, "");
  src = src.replace(/type\s+\w+\s*=\s*[^;]+;/g, "");

  src = src.trim();

  if (!/\bfunction\s+App\b|\bconst\s+App\s*=|\bclass\s+App\b/.test(src)) {
    if (src.trim().startsWith("<")) {
      src = "function App() {\n  return (" + src + ");\n}";
    } else if (/\breturn\b/.test(src)) {
      src = "function App() {\n  " + src + "\n}";
    } else {
      src =
        'function App() {\n  return (<div className="min-h-screen flex items-center justify-center p-8 bg-zinc-950 text-white"><p>Generated content</p></div>);\n}';
    }
  }

  const needsHooks =
    /\b(useState|useEffect|useMemo|useCallback|useRef)\s*\(/.test(src) &&
    !/\bReact\.(useState|useEffect)/.test(src);
  if (needsHooks) {
    src =
      "const { useState, useEffect, useMemo, useCallback, useRef } = React;\n" + src;
  }

  if (/\bimport\b/.test(src)) {
    src = src
      .split("\n")
      .filter((l) => !/\bimport\b/.test(l))
      .join("\n");
  }

  return src.trim();
}

export function buildRunnableHtml(componentSrc: string, extraCss = ""): string {
  const safe = sanitizeForPreview(componentSrc);

  let b64 = "";
  try {
    if (typeof Buffer !== "undefined") {
      b64 = Buffer.from(safe, "utf8").toString("base64");
    } else {
      b64 = btoa(unescape(encodeURIComponent(safe)));
    }
  } catch {
    b64 = "";
  }

  if (!b64) {
    return '<!DOCTYPE html><html><body style="background:#111;color:#aaa;font-family:system-ui;padding:2rem">Failed to encode preview</body></html>';
  }

  const css = String(extraCss || "").replace(/<\/style/gi, "<\\/style");

  return [
    "<!DOCTYPE html>",
    '<html lang="en"><head>',
    '<meta charset="utf-8"/>',
    '<meta name="viewport" content="width=device-width,initial-scale=1"/>',
    '<script src="https://cdn.tailwindcss.com"></script>',
    '<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"></script>',
    '<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"></script>',
    '<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>',
    "<style>",
    "*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#fafafa}",
    "#root{min-height:100vh}",
    "#__err{display:none;padding:1rem;margin:1rem;border-radius:12px;color:#fecaca;background:#450a0a;font-family:monospace;font-size:12px;white-space:pre-wrap;word-break:break-word}",
    css,
    "</style>",
    "</head><body>",
    '<div id="__err"></div>',
    '<div id="root"></div>',
    "<script>",
    "window.__PREVIEW_B64__ = " + JSON.stringify(b64) + ";",
    "window.onerror = function(m){",
    '  var e=document.getElementById("__err");',
    '  if(e){e.style.display="block";e.textContent="Preview error: "+m;}',
    "};",
    "function __boot(){",
    "  try {",
    "    var src = decodeURIComponent(escape(atob(window.__PREVIEW_B64__)));",
    '    src = src.split("\\n").filter(function(l){',
    "      var t=l.trim();",
    '      return t.indexOf("import ")!==0 && t.indexOf("import{")!==0;',
    '    }).join("\\n");',
    "    if (!window.Babel) throw new Error('Babel not loaded');",
    "    if (!window.React || !window.ReactDOM) throw new Error('React not loaded');",
    '    var out = Babel.transform(src, { presets: ["react"] }).code;',
    "    eval(out);",
    '    if (typeof App === "undefined") throw new Error("No App component. Use: export default function App(){...}");',
    '    ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));',
    "  } catch (e) {",
    '    var err = document.getElementById("__err");',
    '    err.style.display = "block";',
    '    err.textContent = "Preview error: " + (e && e.message ? e.message : String(e));',
    "  }",
    "}",
    "if (window.Babel && window.React) __boot();",
    "else setTimeout(__boot, 150);",
    "</script>",
    "</body></html>",
  ].join("\n");
}
