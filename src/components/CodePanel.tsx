"use client";

import { FileCode, FolderOpen } from "lucide-react";
import { FileNode, cn } from "@/lib/utils";

interface CodePanelProps {
  files: FileNode[];
  activePath: string | null;
  onSelectFile: (path: string) => void;
  onUpdateFile: (path: string, content: string) => void;
}

export default function CodePanel({
  files,
  activePath,
  onSelectFile,
  onUpdateFile,
}: CodePanelProps) {
  const activeFile = files.find((f) => f.path === activePath) || files[0];

  return (
    <div className="flex h-full bg-[#0c0c0e]">
      <div className="w-48 border-r border-zinc-800 flex flex-col">
        <div className="px-3 py-2.5 border-b border-zinc-800 flex items-center gap-2 text-xs text-zinc-400">
          <FolderOpen className="w-3.5 h-3.5" />
          Files
        </div>
        <div className="flex-1 overflow-y-auto py-1">
          {files.map((file) => (
            <button
              key={file.path}
              onClick={() => onSelectFile(file.path)}
              className={cn(
                "w-full text-left px-3 py-1.5 text-xs flex items-center gap-2 truncate hover:bg-zinc-800/60 transition",
                activePath === file.path
                  ? "bg-zinc-800 text-emerald-400"
                  : "text-zinc-400"
              )}
            >
              <FileCode className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{file.path}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-4 py-2 border-b border-zinc-800 text-xs text-zinc-400 truncate">
          {activeFile?.path || "No file selected"}
        </div>
        <textarea
          value={activeFile?.content || ""}
          onChange={(e) => {
            if (activeFile) onUpdateFile(activeFile.path, e.target.value);
          }}
          className="flex-1 w-full bg-transparent p-4 text-zinc-200 monaco-like resize-none focus:outline-none"
          spellCheck={false}
        />
      </div>
    </div>
  );
}
