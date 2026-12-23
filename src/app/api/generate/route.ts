import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserSecrets, useCredit, DAILY_LIMIT } from "@/lib/server-store";
import { hubProviderName, usesApinex, APINEX_BASE, type AIProvider } from "@/lib/ai-models";

const HUB_URL = process.env.API_HUB_URL || "https://xgpt10.cloud.run/api/v1/chat/completions";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const userId = (session.user as { id?: string }).id || session.user.email || "anon";

    const body = await req.json();
    const { prompt, files, history, model: clientModel, provider: clientProvider, skillInstructions, skillName } = body;

    if (!prompt) {
      return NextResponse.json({ error: "Prompt required" }, { status: 400 });
    }

    const creditResult = useCredit(userId);
    if (!creditResult.ok) {
      return NextResponse.json(
        { error: `Daily limit reached (${DAILY_LIMIT}). Try again tomorrow.`, credits: creditResult.credits, dailyLimit: DAILY_LIMIT },
        { status: 429 }
      );
    }

    const secrets = getUserSecrets(userId);
    const backend = secrets.backend || body.backend || { type: "none" };

    let envSecretKeys: string[] = [];
    let envSecretMap: Record<string, string> = { ...(secrets.envSecrets || {}) };
    try {
      const { getPlatformSupabase, isSupabaseConfigured } = await import("@/lib/supabase");
      if (isSupabaseConfigured()) {
        const sb = getPlatformSupabase()!;
        const { data } = await sb.from("env_secrets").select("key_name, key_value").eq("user_id", userId);
        if (data) {
          for (const row of data) {
            envSecretMap[row.key_name] = row.key_value;
            envSecretKeys.push(row.key_name);
          }
        }
      }
    } catch {}
    envSecretKeys = Object.keys(envSecretMap);

    const backendType = backend?.type || "none";
    const provider = (clientProvider || secrets.provider || "free") as AIProvider;
    const model = clientModel || secrets.geminiModel || "free/glm-5.3-flash";

    const fileSummary = (files || [])
      .map((f: { path: string; content?: string }) => `### ${f.path}\n\`\`\`\n${(f.content || "").slice(0, 1500)}\n\`\`\``)
      .join("\n\n");

    const backendHint =
      backend?.type && backend.type !== "none"
        ? `User backend: ${backend.type}. Use env vars for secrets, never hardcode keys.`
        : "No backend connected. Prefer local state.";

    const skillBlock =
      skillInstructions && String(skillInstructions).trim()
        ? `\n\nACTIVE SKILL: "${skillName || "Custom"}"\nFollow these skill rules strictly:\n${String(skillInstructions).trim()}\n`
        : "";

    const system = `You are an expert full-stack engineer in an AI App Builder (like Lovable / Emergent).
Build UI that runs in a browser React+Babel sandbox preview AND as Next.js files.

Rules:
- Short natural language reply first.
- ALWAYS return a JSON code block with updated files when generating UI.
- Main file MUST be path "app/page.tsx" with EXACTLY: export default function App() { ... }
- NEVER write import statements. React is a global. Use React.useState / React.useEffect OR destructure at top: const { useState, useEffect } = React;
- NO next/*, NO npm packages, NO "use client", NO TypeScript types/interfaces.
- UI MUST be visible: min-h-screen, dark or colored background, real content (not empty/white).
- For games: canvas or div-based game loop with buttons. For apps: working forms/state. For websites: full sections.
- Include FULL file content in JSON. Always update app/page.tsx.
- ${backendHint}${skillBlock}
- Available secret env keys (values server-side only, never print them): ${envSecretKeys.join(", ") || "none"}
- If backend is connected (${backendType}), generate real client code for that backend using env keys.

Current files:
${fileSummary}

REQUIRED format when changing code:
\`\`\`json
{
  "message": "What you built",
  "files": [
    { "path": "app/page.tsx", "content": "export default function App() {\\n  const [n, setN] = React.useState(0);\\n  return (\\n    <main className=\\"min-h-screen p-8 bg-zinc-950 text-white\\">...</main>\\n  );\\n}\\n", "language": "tsx" }
  ]
}
\`\`\`
Include FULL file content. Always include app/page.tsx as the main screen.`;

    const messages = [
      { role: "system", content: system },
      ...(history || []).slice(-6).map((m: { role: string; content: string }) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      })),
      { role: "user", content: prompt },
    ];

    let content = "";
    let lastError = "";

    const apinexKey = process.env.APINEX_API_KEY || process.env.APINEX_KEY;
    if (apinexKey && (usesApinex(provider, model) || provider === "apinex" || provider === "free")) {
      try {
        const res = await fetch(`${APINEX_BASE}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apinexKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ model, messages, temperature: 0.4, stream: false }),
        });
        if (res.ok) {
          const data = await res.json();
          content = data.choices?.[0]?.message?.content || "";
        } else {
          lastError = `APInex: ${(await res.text()).slice(0, 200)}`;
        }
      } catch (e: unknown) {
        lastError = e instanceof Error ? e.message : "APInex failed";
      }
    }

    const hubKey = process.env.API_HUB_KEY || process.env.XGPT_API_KEY;
    if (!content && hubKey) {
      try {
        const hubProvider = hubProviderName(provider, model);
        const hubRes = await fetch(HUB_URL, {
          method: "POST",
          headers: { Authorization: `Bearer ${hubKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ provider: hubProvider, model, messages, temperature: 0.4, stream: false }),
        });
        if (hubRes.ok) {
          const data = await hubRes.json();
          content = data.choices?.[0]?.message?.content || data.content || data.message || "";
        } else {
          lastError = `Hub: ${(await hubRes.text()).slice(0, 200)}`;
        }
      } catch (e: unknown) {
        lastError = e instanceof Error ? e.message : "Hub request failed";
      }
    }

    if (!content && (provider === "gemini" || provider === "hub")) {
      const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
      if (geminiKey) {
        const geminiModels = [
          model.startsWith("gemini") ? model : "gemini-2.0-flash",
          "gemini-2.0-flash",
        ];
        const contents = messages
          .filter((m) => m.role !== "system")
          .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
        const systemText = messages.find((m) => m.role === "system")?.content || system;
        for (const gm of geminiModels) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(gm)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
            const geminiRes = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemText }] },
                contents,
                generationConfig: { temperature: 0.4, maxOutputTokens: 8192 },
              }),
            });
            if (geminiRes.ok) {
              const data = await geminiRes.json();
              content = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "";
              if (content) break;
            } else {
              lastError = `Gemini: ${(await geminiRes.text()).slice(0, 200)}`;
            }
          } catch (e: unknown) {
            lastError = e instanceof Error ? e.message : "Gemini failed";
          }
        }
      }
    }

    if (!content && (provider === "groq" || provider === "hub")) {
      const groqKey = process.env.GROQ_API_KEY;
      if (groqKey) {
        const groqModel =
          model.includes("llama") || model.includes("mixtral") || model.includes("gemma") || model.includes("deepseek")
            ? model
            : "llama-3.3-70b-versatile";
        try {
          const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: { Authorization: `Bearer ${groqKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model: groqModel, messages, temperature: 0.4, max_tokens: 8192 }),
          });
          if (groqRes.ok) {
            const data = await groqRes.json();
            content = data.choices?.[0]?.message?.content || "";
          } else {
            lastError = `Groq: ${(await groqRes.text()).slice(0, 200)}`;
          }
        } catch (e: unknown) {
          lastError = e instanceof Error ? e.message : "Groq failed";
        }
      }
    }

    if (!content) {
      return NextResponse.json(
        {
          error: lastError || "No AI provider configured. Set APINEX_API_KEY or API_HUB_KEY / GEMINI_API_KEY on the server.",
          credits: creditResult.credits,
          dailyLimit: DAILY_LIMIT,
        },
        { status: 502 }
      );
    }

    let updatedFiles = files;
    let message = content;

    function tryParseFiles(raw: string): { message?: string; files?: any[] } | null {
      try { return JSON.parse(raw); } catch { return null; }
    }
    let parsed: any = null;
    const jsonMatch = content.match(/```json\s*([\s\S]*?)```/i);
    if (jsonMatch) parsed = tryParseFiles(jsonMatch[1].trim());
    if (!parsed) {
      const brace = content.match(/\{[\s\S]*"files"\s*:\s*\[[\s\S]*\][\s\S]*\}/);
      if (brace) parsed = tryParseFiles(brace[0]);
    }
    if (parsed) {
      if (parsed.message) message = parsed.message;
      if (Array.isArray(parsed.files) && parsed.files.length) {
        const map = new Map((files || []).map((f: { path: string; content?: string; language?: string }) => [f.path, { ...f }]));
        for (const f of parsed.files) {
          if (!f?.path || typeof f.content !== "string") continue;
          let c = f.content;
          if (c.includes("\\n") && !c.includes("\n")) {
            try { c = JSON.parse('"' + c.replace(/"/g, '\\"') + '"'); } catch {}
          }
          map.set(f.path, {
            path: f.path,
            content: c,
            language: f.language || (f.path.endsWith(".tsx") || f.path.endsWith(".ts") ? "tsx" : "txt"),
          });
        }
        updatedFiles = Array.from(map.values());
      }
    }

    if (updatedFiles === files || !updatedFiles?.length) {
      const tsxMatch = content.match(/```(?:tsx|jsx|typescript|javascript)\s*([\s\S]*?)```/);
      if (tsxMatch && tsxMatch[1].trim().length > 20) {
        const map = new Map((files || []).map((f: any) => [f.path, { ...f }]));
        map.set("app/page.tsx", { path: "app/page.tsx", content: tsxMatch[1].trim(), language: "tsx" });
        updatedFiles = Array.from(map.values());
        if (!jsonMatch) {
          message = content.replace(/```[\s\S]*?```/g, "").trim() || "Updated app/page.tsx";
        }
      }
    }

    if (Array.isArray(updatedFiles) && updatedFiles.length) {
      updatedFiles = updatedFiles.map((f: { path: string; content?: string; language?: string }) => {
        let c = String(f.content || "");
        c = c.replace(/^["']use client["'];?\s*/gim, "");
        c = c.replace(/^\s*import\b[^\n]*$/gm, "");
        c = c.replace(/import\s+[\s\S]*?from\s*["'][^"']+["']\s*;?/g, "");
        if (/\buseState\s*\(/.test(c) && !/React\.useState/.test(c) && !/const\s*\{[^}]*useState/.test(c)) {
          c = "const { useState, useEffect, useMemo, useCallback, useRef } = React;\n" + c;
        }
        return { ...f, content: c };
      });
      const hasPage = updatedFiles.some((f: { path: string }) =>
        f.path === "app/page.tsx" || f.path.endsWith("/page.tsx") || f.path === "page.tsx"
      );
      if (!hasPage) {
        const first = updatedFiles.find((f: { path: string; content?: string }) =>
          (f.path.endsWith(".tsx") || f.path.endsWith(".jsx")) && (f.content || "").length > 30
        );
        if (first) {
          updatedFiles = [
            { path: "app/page.tsx", content: first.content, language: "tsx" },
            ...updatedFiles,
          ];
        }
      }
    }

    return NextResponse.json({
      message,
      files: updatedFiles,
      credits: creditResult.credits,
      dailyLimit: DAILY_LIMIT,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    console.error(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
