"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";

interface PreviewPanelProps {
  htmlContent: string;
}

export default function PreviewPanel({ htmlContent }: PreviewPanelProps) {
  const [key, setKey] = useState(0);

  const srcDoc = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; background: #09090b; color: #fafafa; }
  </style>
</head>
<body>
  <div style="padding: 2rem;">
    <div style="border: 1px dashed #3f3f46; border-radius: 12px; padding: 2rem; text-align: center; color: #a1a1aa;">
      <p style="font-size: 1.1rem; margin-bottom: 0.5rem;">Live Preview</p>
      <p style="font-size: 0.85rem;">This is a simplified preview panel.</p>
      <p style="font-size: 0.8rem; margin-top: 1rem;">For full Next.js + React preview, connect a sandbox (Sandpack / WebContainers) or export & run locally.</p>
    </div>
  </div>
</body>
</html>
`;

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
        <span className="text-xs text-zinc-400">Preview</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setKey((k) => k + 1)}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="flex-1 bg-white">
        <iframe
          key={key}
          title="preview"
          srcDoc={srcDoc}
          className="w-full h-full border-0"
          sandbox="allow-scripts"
        />
      </div>
    </div>
  );
}
