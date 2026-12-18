import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserSecrets, useCredit, DAILY_LIMIT } from "@/lib/server-store";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const userId = (session.user as { id?: string }).id || session.user.email || "anon";

    const body = await req.json();
    const { prompt, files, history, apiKey: clientKey, model: clientModel, provider } = body;

    if (!prompt) {
      return NextResponse.json({ error: "Prompt required" }, { status: 400 });
    }

    const creditResult = useCredit(userId);
    if (!creditResult.ok) {
      return NextResponse.json(
        {
          error: `Daily limit reached (${DAILY_LIMIT} credits). Comes back tomorrow.`,
          credits: creditResult.credits,
          dailyLimit: DAILY_LIMIT,
        },
        { status: 429 }
      );
    }

    const secrets = getUserSecrets(userId);
    const backend = secrets.backend || body.backend || { type: "none" };
    const apiKey =
      clientKey || secrets.geminiKey || process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY;
    const model = clientModel || secrets.geminiModel || "gemini-2.0-flash";
    const useProvider = provider || secrets.provider || "gemini";

    const fileSummary = (files || [])
      .map(
        (f: { path: string; content?: string }) =>
          `### ${f.path}\n\`\`\`\n${(f.content || "").slice(0, 1500)}\n\`\`\``
      )
      .join("\n\n");

    const backendHint =
      backend?.type && backend.type !== "none"
        ? `User backend: ${backend.type}. Use client-safe patterns and env vars for secrets. NEVER embed real keys in code.`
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

    if (!apiKey) {
      return NextResponse.json({
        message: `Understood: "${prompt}"\n\nAdd a free Gemini API key in Settings (https://aistudio.google.com/apikey) or set GEMINI_API_KEY on Vercel.`,
        files,
        credits: creditResult.credits,
        dailyLimit: DAILY_LIMIT,
      });
    }

    let content = "";

    if (useProvider === "groq") {
      const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model:
            model.includes("llama") || model.includes("mixtral") || model.includes("gemma")
              ? model
              : "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: system },
            ...(history || []).slice(-6).map((m: any) => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: m.content,
            })),
            { role: "user", content: prompt },
          ],
          temperature: 0.4,
          max_tokens: 8192,
        }),
      });
      if (!groqRes.ok) {
        const errText = await groqRes.text();
        return NextResponse.json(
          { error: `Groq error: ${errText.slice(0, 250)}`, credits: creditResult.credits },
          { status: 502 }
        );
      }
      const data = await groqRes.json();
      content = data.choices?.[0]?.message?.content || "";
    } else {
      const contents: { role: string; parts: { text: string }[] }[] = [];
      for (const m of (history || []).slice(-6)) {
        contents.push({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: String(m.content || "") }],
        });
      }
      contents.push({ role: "user", parts: [{ text: prompt }] });

      const geminiModel = model.startsWith("gemini") ? model : "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;

      let geminiRes = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 8192 },
        }),
      });

      if (!geminiRes.ok && geminiRes.status === 404) {
        const fbUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
        geminiRes = await fetch(fbUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 8192 },
          }),
        });
      }

      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        return NextResponse.json(
          { error: `Gemini error: ${errText.slice(0, 300)}`, credits: creditResult.credits },
          { status: 502 }
        );
      }
      const geminiData = await geminiRes.json();
      content =
        geminiData?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("") || "";
    }

    let updatedFiles = files;
    let message = content;
    const jsonMatch = content.match(/```json\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);
        if (parsed.message) message = parsed.message;
        if (Array.isArray(parsed.files)) {
          const map = new Map((files || []).map((f: any) => [f.path, f]));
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
