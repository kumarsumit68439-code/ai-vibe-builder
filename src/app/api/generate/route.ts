import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, files, backend, history, apiKey } = body;

    if (!prompt) {
      return NextResponse.json({ error: "Prompt required" }, { status: 400 });
    }

    // Build context for the model
    const fileSummary = (files || [])
      .map((f: any) => `### ${f.path}\n\`\`\`\n${f.content?.slice(0, 1200) || ""}\n\`\`\``)
      .join("\n\n");

    const backendHint =
      backend?.type && backend.type !== "none"
        ? `User has connected backend: ${backend.type}. Generate code that uses it correctly (client-side safe patterns). Do NOT put real secrets in code.`
        : "No backend connected yet. Use local state or suggest connecting one.";

    const system = `You are an expert full-stack engineer inside an AI App Builder.
You help users build Next.js + React + Tailwind apps by generating and updating code files.

Rules:
- Always respond with a short natural language message first.
- Then if you change code, return a JSON block with the updated files array.
- Prefer TypeScript, Tailwind, modern React (App Router).
- Keep files focused and production-quality.
- ${backendHint}

Current files:
${fileSummary}

When you update files, end your reply with a valid JSON object like:
\`\`\`json
{
  "message": "I added a todo list with local state.",
  "files": [
    { "path": "app/page.tsx", "content": "...full file content...", "language": "tsx" }
  ]
}
\`\`\`
Only include files you changed or created.`;

    // If no API key, return a helpful mock response so the UI still works
    if (!apiKey) {
      const mockMessage = `I understand you want: "${prompt}"

To generate real high-quality code, add a free Groq API key in Settings (https://console.groq.com).

For now I can only show the structure. Here's a simple starting point you can edit in the Code tab.`;

      return NextResponse.json({
        message: mockMessage,
        files: files, // keep existing
      });
    }

    // Call Groq (free tier, very fast)
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile", // strong free model on Groq
        messages: [
          { role: "system", content: system },
          ...(history || []).slice(-6).map((m: any) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
          })),
          { role: "user", content: prompt },
        ],
        temperature: 0.4,
        max_tokens: 4096,
      }),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return NextResponse.json(
        { error: `Groq API error: ${groqRes.status} – ${errText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const groqData = await groqRes.json();
    const content: string = groqData.choices?.[0]?.message?.content || "";

    // Try to extract JSON files block
    let updatedFiles = files;
    let message = content;

    const jsonMatch = content.match(/```json\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);
        if (parsed.message) message = parsed.message;
        if (Array.isArray(parsed.files)) {
          // Merge with existing files
          const map = new Map(files.map((f: any) => [f.path, f]));
          for (const f of parsed.files) {
            map.set(f.path, f);
          }
          updatedFiles = Array.from(map.values());
        }
      } catch {
        // keep original message
      }
    }

    return NextResponse.json({
      message,
      files: updatedFiles,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || "Internal error" },
      { status: 500 }
    );
  }
}
