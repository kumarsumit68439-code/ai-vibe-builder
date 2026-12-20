import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type BackendType = "supabase" | "neon" | "mongodb" | "firebase" | "none";

export interface BackendConfig {
  type: BackendType;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseServiceKey?: string;
  neonConnectionString?: string;
  mongoUri?: string;
  firebaseConfig?: string;
}

export interface FileNode {
  path: string;
  content: string;
  language?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  workshopId?: string;
  messages: Message[];
  files: FileNode[];
  backend: BackendConfig;
  createdAt: number;
  updatedAt: number;
}

export interface Workshop {
  id: string;
  name: string;
  projectIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  instructions: string;
  createdAt: number;
}

export const DEFAULT_FILES: FileNode[] = [
  {
    path: "app/page.tsx",
    language: "tsx",
    content: `export default function App() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-950 text-white">
      <div className="text-center space-y-4 p-8">
        <h1 className="text-4xl font-bold">Welcome to your App</h1>
        <p className="text-zinc-400">Describe what you want to build in the chat.</p>
      </div>
    </main>
  );
}
`,
  },
  {
    path: "app/layout.tsx",
    language: "tsx",
    content: `export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-950 text-white">{children}</body>
    </html>
  );
}
`,
  },
  {
    path: "app/globals.css",
    language: "css",
    content: `body {
  margin: 0;
  font-family: system-ui, sans-serif;
}
`,
  },
];
