/** Reliable Babel sandbox preview — no import, visible fallback */

export function sanitizeForPreview(raw: string): string {
  let src = String(raw ?? "");
  src = src.replace(/^\uFEFF/, "");
  src = src.replace(/^["']use client["'];?\s*/gim, "");
  src = src.replace(/^["']use strict["'];?\s*/gim, "");

  for (let i = 0; i < 25; i++) {
    const before = src;
    src = src.replace(/import\s*type\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*type\s+[\w$]+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*\*\s*as\s+[\w$]+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s+[\w$]+\s*,\s*\{[\s\S]*?\}\s*from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s+[\w$]+\s+from\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/import\s*["'`][^"'`]+["'`]\s*;?/g, "");
    src = src.replace(/^\s*import\b[^\n]*$/gm, "");
    src = src.replace(/const\s+[\w$]+\s*=\s*require\s*\([^)]*\)\s*;?/g, "");
    src = src.replace(/require\s*\([^)]*\)\s*;?/g, "");
    if (src === before) break;
  }

  src = src
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      if (/^import\b/.test(t)) return false;
      if (/^export\s*\{/.test(t) && /from\s*['"]/.test(t)) return false;
      return true;
    })
    .join("\n");

  src = src.replace(/export\s+default\s+async\s+function\s+[\w$]+/g, "function App");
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
  src = src.replace(/:\s*string\b/g, "");
  src = src.replace(/:\s*number\b/g, "");
  src = src.replace(/:\s*boolean\b/g, "");
  src = src.replace(/:\s*any\b/g, "");
  src = src.replace(/interface\s+[\w$]+\s*\{[\s\S]*?\n\}/g, "");
  src = src.replace(/type\s+[\w$]+\s*=\s*[^;]+;/g, "");

  src = src.trim();

  if (!/\bfunction\s+App\b|\bconst\s+App\s*=|\bclass\s+App\b|\blet\s+App\s*=|\bvar\s+App\s*=/.test(src)) {
    if (src.trim().startsWith("<")) {
      src = "function App() {\n  return (" + src + ");\n}";
    } else if (/\breturn\s*\(/.test(src) || /\breturn\s+</.test(src)) {
      src = "function App() {\n  " + src + "\n}";
    } else {
      src =
        'function App() {\n  return (\n    <main style={{minHeight:"100vh",padding:"2rem",background:"#09090b",color:"#fff",fontFamily:"system-ui"}}>\n      <h1 style={{fontSize:"1.5rem"}}>Preview ready</h1>\n      <p style={{color:"#a1a1aa"}}>Describe your app in chat to generate UI.</p>\n    </main>\n  );\n}';
    }
  }

  if (
    /\b(useState|useEffect|useMemo|useCallback|useRef|useReducer)\s*\(/.test(src) &&
    !/const\s*\{[^}]*useState/.test(src) &&
    !/\bReact\.useState/.test(src)
  ) {
    src =
      "const { useState, useEffect, useMemo, useCallback, useRef, useReducer } = React;\n" +
      src;
  }

  src = src
    .split("\n")
    .filter((l) => !/^\s*import\b/.test(l))
    .join("\n");

  return src.trim();
}

export function buildRunnableHtml(componentSrc: string, extraCss = ""): string {
  const code = sanitizeForPreview(componentSrc);
  const css = String(extraCss || "")
    .replace(/@tailwind\s+\w+;\s*/g, "")
    .replace(/@apply[^;]+;/g, "")
    .replace(/<\/style/gi, "<\\/style");

  let b64 = "";
  try {
    if (typeof Buffer !== "undefined") {
      b64 = Buffer.from(code, "utf8").toString("base64");
    } else {
      b64 = btoa(unescape(encodeURIComponent(code)));
    }
  } catch {
    b64 = "";
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<script src="https://cdn.tailwindcss.com"><\/script>
<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"><\/script>
<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"><\/script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;min-height:100%;background:#09090b;color:#fafafa;overflow-x:hidden}
  #root{min-height:100vh}
  #__err{display:none;padding:1rem;margin:1rem;border-radius:12px;color:#fecaca;background:#450a0a;font-family:ui-monospace,monospace;font-size:12px;white-space:pre-wrap;word-break:break-word}
  ${css}
</style>
</head>
<body>
<div id="__err"></div>
<div id="root"></div>
<script>
window.__SRC_B64__ = ${JSON.stringify(b64)};
window.onerror = function(m,s,l,c,e){
  var el=document.getElementById("__err");
  if(el){el.style.display="block";el.textContent="Preview error: "+(e&&e.message?e.message:m);}
};
function showErr(msg){
  var el=document.getElementById("__err");
  if(el){el.style.display="block";el.textContent="Preview error: "+msg;}
  try{
    document.getElementById("root").innerHTML =
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:2rem;background:#09090b;color:#fff;font-family:system-ui;text-align:center">' +
      '<div><p style="color:#f87171;margin-bottom:8px">Preview failed</p><p style="color:#a1a1aa;font-size:13px;max-width:360px">'+String(msg).replace(/</g,"<")+'</p></div></div>';
  }catch(_e){}
}
function boot(){
  try{
    if(!window.React||!window.ReactDOM||!window.Babel){
      setTimeout(boot,80);
      return;
    }
    var src = decodeURIComponent(escape(atob(window.__SRC_B64__||"")));
    if(!src||!src.trim()){ showErr("Empty component source"); return; }
    src = src.split("\\n").filter(function(line){
      var t=line.trim();
      return t.indexOf("import ")!==0 && t.indexOf("import{")!==0 && t.indexOf("import'")!==0 && t.indexOf('import"')!==0;
    }).join("\\n");
    var out;
    try{
      out = Babel.transform(src, { presets: [["react", { runtime: "classic" }]] }).code;
    }catch(be){
      showErr("Babel: "+(be.message||be));
      return;
    }
    if(/\\bimport\\b/.test(out)){
      out = out.split("\\n").filter(function(l){ return l.trim().indexOf("import")!==0; }).join("\\n");
    }
    try{
      if(typeof _jsx==="undefined"){
        window._jsx=function(t,p,k){return React.createElement(t,p?Object.assign({},p,{key:k}):p);};
        window._jsxs=window._jsx;
        window._Fragment=React.Fragment;
      }
      eval(out);
    }catch(ee){
      showErr("Runtime: "+(ee.message||ee));
      return;
    }
    if(typeof App==="undefined"){
      showErr("No App component. AI must use: export default function App(){...}");
      return;
    }
    var rootEl = document.getElementById("root");
    ReactDOM.createRoot(rootEl).render(React.createElement(App));
  }catch(e){
    showErr(e&&e.message?e.message:String(e));
  }
}
boot();
<\/script>
</body>
</html>`;
}
