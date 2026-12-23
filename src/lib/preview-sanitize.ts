/** AST-level import removal via Babel + runnable HTML */

export function sanitizeForPreview(raw: string): string {
  let src = String(raw ?? "");
  src = src.replace(/^\uFEFF/, "");
  src = src.replace(/^["']use client["'];?\s*/gim, "");
  src = src.replace(/^["']use strict["'];?\s*/gim, "");

  for (let i = 0; i < 30; i++) {
    const before = src;
    src = src.replace(/import\s*type\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*type\s+[\w$]+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*\*\s*as\s+[\w$]+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s+[\w$]+\s*,\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s+[\w$]+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/^\s*import\b[^\n]*$/gm, "");
    src = src.replace(/(^|\n)\s*import\b[\s\S]*?from\s*["'`][^"'`]+["'`]\s*;?/g, "$1");
    src = src.replace(/const\s+[\w$]+\s*=\s*require\s*\([^)]*\)\s*;?/g, "");
    src = src.replace(/require\s*\([^)]*\)\s*;?/g, "");
    if (src === before) break;
  }

  src = src
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      if (!t) return true;
      if (/^import\b/.test(t)) return false;
      if (/^export\s*\{/.test(t) && /from\s*['"]/.test(t)) return false;
      return true;
    })
    .join("\n");

  src = src.replace(/export\s+default\s+async\s+function\s+[\w$]+/g, "async function App");
  src = src.replace(/export\s+default\s+function\s+[\w$]+/g, "function App");
  src = src.replace(/export\s+default\s+function\b/g, "function App");
  src = src.replace(/export\s+default\s+class\s+[\w$]+/g, "class App");
  src = src.replace(/export\s+default\s+([\w$]+)\s*;?/g, (_m, name) =>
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
  src = src.replace(/interface\s+[\w$]+\s*\{[\s\S]*?\n\}/g, "");
  src = src.replace(/type\s+[\w$]+\s*=\s*[^;]+;/g, "");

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

  if (
    /\b(useState|useEffect|useMemo|useCallback|useRef)\s*\(/.test(src) &&
    !/\bReact\.(useState|useEffect)/.test(src)
  ) {
    src =
      "const { useState, useEffect, useMemo, useCallback, useRef } = React;\n" + src;
  }

  src = src
    .split("\n")
    .filter((l) => !/\bimport\b/.test(l))
    .join("\n");

  return src.trim();
}

export function buildRunnableHtml(componentSrc: string, extraCss = ""): string {
  const safe = sanitizeForPreview(componentSrc);
  const finalSrc = safe
    .split("\n")
    .filter((l) => !/\bimport\b/.test(l))
    .join("\n");

  let b64 = "";
  try {
    if (typeof Buffer !== "undefined") {
      b64 = Buffer.from(finalSrc, "utf8").toString("base64");
    } else {
      b64 = btoa(unescape(encodeURIComponent(finalSrc)));
    }
  } catch {
    b64 = "";
  }

  if (!b64) {
    return '<!DOCTYPE html><html><body style="background:#111;color:#aaa;padding:2rem;font-family:system-ui">Encode failed</body></html>';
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
    "window.__PREVIEW_B64__=" + JSON.stringify(b64) + ";",
    "window.onerror=function(m){var e=document.getElementById('__err');if(e){e.style.display='block';e.textContent='Preview error: '+m;};",
    "function __strip(src){",
    "  var lines=src.split('\\n');",
    "  var out=[];",
    "  for(var i=0;i<lines.length;i++){",
    "    var t=lines[i].trim();",
    "    if(/^import\\b/.test(t)) continue;",
    "    if(/\\bimport\\b/.test(t) && /from\\s*['\"]/.test(t)) continue;",
    "    out.push(lines[i]);",
    "  }",
    "  return out.join('\\n');",
    "}",
    "function __boot(){",
    "  try{",
    "    if(!window.Babel||!window.React||!window.ReactDOM) throw new Error('Libs not loaded');",
    "    var src=decodeURIComponent(escape(atob(window.__PREVIEW_B64__)));",
    "    src=__strip(src);",
    "    try{",
    "      Babel.registerPlugin('strip-imports-ast', function(_babel){",
    "        return { visitor: {",
    "          ImportDeclaration: function(path){ path.remove(); },",
    "          ExportNamedDeclaration: function(path){",
    "            if(path.node.declaration) path.replaceWith(path.node.declaration);",
    "            else path.remove();",
    "          },",
    "          ExportDefaultDeclaration: function(path){",
    "            var d=path.node.declaration;",
    "            if(d && d.type==='FunctionDeclaration'){",
    "              d.id={type:'Identifier',name:'App'};",
    "              path.replaceWith(d);",
    "            } else if(d){",
    "              path.replaceWith({type:'VariableDeclaration',kind:'const',declarations:[{type:'VariableDeclarator',id:{type:'Identifier',name:'App'},init:d}]});",
    "            } else path.remove();",
    "          }",
    "        }};",
    "      });",
    "    }catch(_e){}",
    "    var out=Babel.transform(src,{presets:['react'],plugins:['strip-imports-ast']}).code;",
    "    out=__strip(out);",
    "    if(/\\bimport\\b/.test(out)){",
    "      out=out.split('\\n').filter(function(l){return l.indexOf('import')===-1;}).join('\\n');",
    "    }",
    "    eval(out);",
    "    if(typeof App==='undefined') throw new Error('No App component. Need: export default function App(){...}');",
    "    ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App));",
    "  }catch(e){",
    "    var err=document.getElementById('__err');",
    "    err.style.display='block';",
    "    err.textContent='Preview error: '+(e&&e.message?e.message:String(e));",
    "  }",
    "}",
    "if(window.Babel&&window.React) __boot(); else setTimeout(__boot,200);",
    "</script>",
    "</body></html>",
  ].join("\n");
}
