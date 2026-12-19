import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPlatformSupabase, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const userId = (session.user as { id?: string }).id || session.user.email || "";
    if (!userId) return NextResponse.json({ error: "No user" }, { status: 401 });

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ configured: false, project: null });
    }

    const sb = getPlatformSupabase()!;
    const { data, error } = await sb
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message, configured: true }, { status: 500 });
    }

    return NextResponse.json({
      configured: true,
      project: data
        ? {
            name: data.name,
            files: data.files || [],
            messages: data.messages || [],
            backendType: data.backend_type || "none",
            activeSkillId: data.active_skill_id,
            updatedAt: data.updated_at,
          }
        : null,
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const userId = (session.user as { id?: string }).id || session.user.email || "";
    if (!userId) return NextResponse.json({ error: "No user" }, { status: 401 });

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase not configured on server", configured: false },
        { status: 503 }
      );
    }

    const body = await req.json();
    const { name, files, messages, backendType, activeSkillId } = body;

    const sb = getPlatformSupabase()!;
    const row = {
      user_id: userId,
      name: name || "Untitled App",
      files: files || [],
      messages: messages || [],
      backend_type: backendType || "none",
      active_skill_id: activeSkillId || null,
      updated_at: new Date().toISOString(),
    };

    const { error } = await sb.from("projects").upsert(row, { onConflict: "user_id" });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, configured: true });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 500 }
    );
  }
}
