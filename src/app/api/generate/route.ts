import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserSecrets, useCredit, DAILY_LIMIT } from "@/lib/server-store";
import { hubProviderName, type AIProvider } from "@/lib/ai-models";

const HUB_URL = process.env.API_HUB_URL || "https://xgpt10.cloud.run/api/v1/chat/completions";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const userId = (session.user as { id?: string }).id || session.user.email || "anon";

    const body = await req.json();
    const { prompt, files, history, model: clientModel, provider: clientProvider } = body;

    if (!prompt) {
      return NextResponse.json({ error: "Prompt required" }, { status: 400 });
    }

    const creditResult = useCredit(userId);
    if (!creditResult.ok) {
      return NextResponse.json(
        {
          error: `Daily limit reached (${DAILY_LIMIT}). Try again tomorrow.`,
          credits: creditResult.credits,
          dailyLimit: DAILY_LIMIT,
        },
        { status: 429 }
      );
    }

    const secrets = getUserSecrets(userId);
    const backend = secrets.backend || body.backend || { type: "none" };
    const provider = (clientProvider || secrets.provider || "hub") as AIProvider;
    const model = clientModel || secrets.geminiModel || "gemini-3.8-flash";

    const fileSummary = (files || [])
      .map(
        (f: { path: string; content?: string }) =>
          `### ${f.path}\n\`\`\`\n${(f.content || "").slice(0, 1500)}\n\`\`\``
      )
      .join("\n\n");

    const backendHint =
      backend?.type && backend.type !== "none"
        ? `User backend: ${backend.type}. Use env vars for secrets, never hardcode keys.`
        : "No backend connected. Prefer local state.";

    const system = `You are an expert full-stack engineer in an AI App Builder.
Build production-quality Next.js + React + Tailwind (App Router) code.

Rules:
- Short natural language reply first.
- Then a JSON block with updated files when code changes.
- TypeScript, Tailwind, modern React.
- ${backendHint}

Current files:
${fileSummary}

End with JSON when changing code:
\`\`\`json
{
  "message": "What you did",
  "files": [
    { "path": "app/page.tsx", "content": "...full content...", "language": "tsx" }
  ]
}
\`\`\`
Only include changed/created files.`;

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

    const hubKey = process.env.API_HUB_KEY || process.env.XGPT_API_KEY;
    if (hubKey) {
      try {
        const hubProvider = hubProviderName(provider, model);
        const hubRes = await fetch(HUB_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hubKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            provider: hubProvider,
            model,
            messages,
            temperature: 0.4,
            stream: false,
          }),
        });
        if (hubRes.ok) {
          const data = await hubRes.json();
          content =
            data.choices?.[0]?.message?.content ||
            data.content ||
            data.message ||
            "";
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
          model.startsWith("gemini") ? model : "gemini-3.8-flash",
          "gemini-3.8-flash",
          "gemini-3.1-flash-lite",
          "gemini-2.5-flash-lite",
          "gemini-2.0-flash",
        ];
        const contents = messages
          .filter((m) => m.role !== "system")
          .map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          }));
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
              content =
                data?.candidates?.[0]?.content?.parts
                  ?.map((p: { text?: string }) => p.text || "")
                  .join("") || "";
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
          model.includes("llama") ||
          model.includes("mixtral") ||
          model.includes("gemma") ||
          model.includes("deepseek")
            ? model
            : "llama-3.3-70b-versatile";
        try {
          const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${groqKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: groqModel,
              messages,
              temperature: 0.4,
              max_tokens: 8192,
            }),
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

    if (!content && provider === "openrouter") {
      const orKey = process.env.OPENROUTER_API_KEY;
      if (orKey) {
        try {
          const orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${orKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ model, messages, temperature: 0.4 }),
          });
          if (orRes.ok) {
            const data = await orRes.json();
            content = data.choices?.[0]?.message?.content || "";
          } else {
            lastError = `OpenRouter: ${(await orRes.text()).slice(0, 200)}`;
          }
        } catch (e: unknown) {
          lastError = e instanceof Error ? e.message : "OpenRouter failed";
        }
      }
    }

    if (!content) {
      return NextResponse.json(
        {
          error: lastError || "AI not configured on server.",
          credits: creditResult.credits,
          dailyLimit: DAILY_LIMIT,
        },
        { status: 502 }
      );
    }

    let updatedFiles = files;
    let message = content;
    const jsonMatch = content.match(/```json\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);
        if (parsed.message) message = parsed.message;
        if (Array.isArray(parsed.files)) {
          const map = new Map((files || []).map((f: { path: string }) => [f.path, f]));
          for (const f of parsed.files) map.set(f.path, f);
          updatedFiles = Array.from(map.values());
        }
      } catch {}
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
