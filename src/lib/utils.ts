import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type BackendType = "supabase" | "neon" | "mongodb" | "firebase" | "none";

export interface BackendConfig {
  type: BackendType;
  // Supabase
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseServiceKey?: string;
  // Neon
  neonConnectionString?: string;
  // MongoDB
  mongoUri?: string;
  // Firebase
  firebaseConfig?: string; // JSON string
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
  messages: Message[];
  files: FileNode[];
  backend: BackendConfig;
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_FILES: FileNode[] = [
  {
    path: "app/page.tsx",
    language: "tsx",
    content: `export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-950 text-white">
      <div className="text-center space-y-4">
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
    content: `import "./globals.css";

export const metadata = {
  title: "My App",
  description: "Built with AI Vibe Builder",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`,
  },
  {
    path: "app/globals.css",
    language: "css",
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  font-family: system-ui, sans-serif;
}
`,
  },
];
