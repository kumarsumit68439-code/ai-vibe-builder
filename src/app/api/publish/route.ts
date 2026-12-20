import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { sanitizeForPreview, buildRunnableHtml } from "@/lib/preview-sanitize";

const memory = new Map<string, { html: string; name: string; userId: string; at: number }>();

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const userId =
      (session.user as { id?: string }).id || session.user.email || "anon";

    const body = await req.json();
    const { projectId, name, files } = body as {
      projectId?: string;
      name?: string;
      files?: { path: string; content?: string }[];
    };

    if (!files?.length) {
      return NextResponse.json({ error: "No files to publish" }, { status: 400 });
    }

    const page =
      files.find((f) => f.path === "app/page.tsx" || f.path.endsWith("page.tsx")) ||
      files.find((f) => f.path.endsWith(".html")) ||
      files[0];

    let html = "";
    if (
      page?.path?.endsWith(".html") ||
      page?.content?.trim().startsWith("<!DOCTYPE") ||
      page?.content?.trim().startsWith("<html")
    ) {
      html = page.content || "";
      if (!html.includes("cdn.tailwindcss")) {
        html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><script src="https://cdn.tailwindcss.com"></script></head><body>${html}</body></html>`;
      }
    } else {
      const src = sanitizeForPreview(page?.content || "");
      html = buildRunnableHtml(src);
    }

    const slug =
      (projectId || "p").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) +
      "-" +
      Date.now().toString(36);

    memory.set(slug, { html, name: name || "Published App", userId, at: Date.now() });

    try {
      const { getPlatformSupabase, isSupabaseConfigured } = await import("@/lib/supabase");
      if (isSupabaseConfigured()) {
        const sb = getPlatformSupabase()!;
        await sb.from("published_apps").upsert({
          slug,
          user_id: userId,
          name: name || "Published App",
          html,
          updated_at: new Date().toISOString(),
        });
      }
    } catch {}

    const origin = req.nextUrl.origin;
    return NextResponse.json({
      ok: true,
      slug,
      url: `${origin}/p/${slug}`,
      message: "Published. Live URL ready.",
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Publish failed" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");
  if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });

  const mem = memory.get(slug);
  if (mem) return NextResponse.json({ html: mem.html, name: mem.name });

  try {
    const { getPlatformSupabase, isSupabaseConfigured } = await import("@/lib/supabase");
    if (isSupabaseConfigured()) {
      const sb = getPlatformSupabase()!;
      const { data } = await sb
        .from("published_apps")
        .select("html, name")
        .eq("slug", slug)
        .maybeSingle();
      if (data?.html) {
        memory.set(slug, { html: data.html, name: data.name, userId: "", at: Date.now() });
        return NextResponse.json({ html: data.html, name: data.name });
      }
    }
  } catch {}

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
