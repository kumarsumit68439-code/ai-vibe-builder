/** Shared: strip module syntax so browser Babel sandbox can run the code */
export function sanitizeForPreview(raw: string): string {
  let src = String(raw || "");
  src = src.replace(/^\uFEFF/, "");
  src = src.replace(/^["']use client["'];?\s*/gim, "");
  src = src.replace(/^["']use strict["'];?\s*/gim, "");

  src = src.replace(/import\s*type\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s*type\s+[\w\s,]+\s+from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s*\*\s*as\s+\w+\s+from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+\w+\s*,\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+\w+\s+from\s*["'][^"']+["']\s*;?/g, "");
  src = src.replace(/import\s+["'][^"']+["']\s*;?/g, "");
  src = src.replace(/^\s*import\b[^\n]*$/gm, "");
  src = src
    .split("\n")
    .filter((l) => !/^\s*import\b/.test(l))
    .join("\n");

  src = src.replace(/const\s+\w+\s*=\s*require\s*\([^)]*\)\s*;?/g, "");
  src = src.replace(/require\s*\([^)]*\)\s*;?/g, "");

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

  return src;
}

export function buildRunnableHtml(componentSrc: string, extraCss = ""): string {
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
  if (!b64) {
    return '<!DOCTYPE html><html><body style="background:#09090b;color:#a1a1aa;font-family:system-ui;display:flex;align-items:center;justify-content:center;min-height:100vh">Encode failed</body></html>';
  }

  return (
    "<!DOCTYPE html>\n" +
    '<html lang="en">\n' +
    "<head>\n" +
    '<meta charset="utf-8"/>\n' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"/>\n' +
    '<script src="https://cdn.tailwindcss.com"></script>\n' +
    '<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"></script>\n' +
    '<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"></script>\n' +
    '<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>\n' +
    "<style>\n" +
    "*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#fafafa}\n" +
    "#root{min-height:100vh}\n" +
    "#__err{display:none;padding:1rem;margin:1rem;border-radius:12px;color:#fecaca;background:#450a0a;font-family:monospace;font-size:12px;white-space:pre-wrap}\n" +
    extraCss +
    "\n</style>\n" +
    "</head>\n" +
    "<body>\n" +
    '<div id="__err"></div>\n' +
    '<div id="root"></div>\n' +
    "<script>\n" +
    'window.onerror=function(m){var e=document.getElementById("__err");if(e){e.style.display="block";e.textContent="Preview error: "+m;};};\n' +
    "</script>\n" +
    "<script>\n" +
    "(function(){\n" +
    "  function run(){\n" +
    "    try{\n" +
    '      var src = decodeURIComponent(escape(atob("' +
    b64 +
    '")));\n' +
    '      src = src.split("\\n").filter(function(l){ return l.indexOf("import ") !== 0 && l.trim().indexOf("import ") !== 0; }).join("\\n");\n' +
    '      while(src.indexOf("import ") >= 0){ src = src.replace(/import\\s[^;\\n]+;?/g, ""); }\n' +
    '      var out = Babel.transform(src, { presets: ["react"] }).code;\n' +
    "      eval(out);\n" +
    '      if(typeof App === "undefined") throw new Error("No App component found");\n' +
    '      ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));\n' +
    "    }catch(e){\n" +
    '      var err = document.getElementById("__err");\n' +
    '      err.style.display = "block";\n' +
    '      err.textContent = "Preview error: " + (e && e.message ? e.message : String(e));\n' +
    "    }\n" +
    "  }\n" +
    "  if(window.Babel && window.React) run();\n" +
    "  else setTimeout(run, 100);\n" +
    "})();\n" +
    "</script>\n" +
    "</body>\n" +
    "</html>"
  );
}
