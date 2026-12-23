import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { sanitizeForPreview, buildRunnableHtml } from "@/lib/preview-sanitize";

const memory = new Map<string, { html: string; name: string; userId: string; at: number }>();

async function saveToSupabase(row: {
  slug: string;
  user_id: string;
  name: string;
  html: string;
  project_id?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const { getPlatformSupabase, isSupabaseConfigured } = await import("@/lib/supabase");
    if (!isSupabaseConfigured()) {
      return { ok: false, error: "Supabase not configured on server" };
    }
    const sb = getPlatformSupabase()!;
    const { error } = await sb.from("published_apps").upsert(
      {
        slug: row.slug,
        user_id: row.user_id,
        name: row.name,
        html: row.html,
        project_id: row.project_id || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : "Supabase save failed" };
  }
}

async function loadFromSupabase(slug: string): Promise<{ html: string; name: string } | null> {
  try {
    const { getPlatformSupabase, isSupabaseConfigured } = await import("@/lib/supabase");
    if (!isSupabaseConfigured()) return null;
    const sb = getPlatformSupabase()!;
    const { data, error } = await sb
      .from("published_apps")
      .select("html, name")
      .eq("slug", slug)
      .maybeSingle();
    if (error || !data?.html) return null;
    return { html: data.html, name: data.name || "Published App" };
  } catch {
    return null;
  }
}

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

    if (!html || html.length < 50) {
      return NextResponse.json({ error: "Empty HTML — generate UI first" }, { status: 400 });
    }

    const slug =
      (projectId || "p").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) +
      "-" +
      Date.now().toString(36);

    memory.set(slug, { html, name: name || "Published App", userId, at: Date.now() });

    const saved = await saveToSupabase({
      slug,
      user_id: userId,
      name: name || "Published App",
      html,
      project_id: projectId,
    });

    if (!saved.ok) {
      console.error("published_apps save failed:", saved.error);
    }

    const origin = req.nextUrl.origin;
    return NextResponse.json({
      ok: true,
      slug,
      url: `${origin}/p/${slug}`,
      persisted: saved.ok,
      message: saved.ok
        ? "Published permanently. Live URL ready."
        : `Published in memory only. Create published_apps table in Supabase. ${saved.error || ""}`,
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

  const db = await loadFromSupabase(slug);
  if (db) {
    memory.set(slug, { html: db.html, name: db.name, userId: "", at: Date.now() });
    return NextResponse.json({ html: db.html, name: db.name });
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
