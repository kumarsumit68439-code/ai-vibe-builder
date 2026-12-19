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

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ configured: false, skills: [] });
    }

    const sb = getPlatformSupabase()!;
    const { data, error } = await sb
      .from("skills")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const skills = (data || []).map(
      (s: {
        id: string;
        name: string;
        description?: string;
        instructions?: string;
        created_at?: string;
      }) => ({
        id: s.id,
        name: s.name,
        description: s.description || "",
        instructions: s.instructions || "",
        createdAt: s.created_at ? new Date(s.created_at).getTime() : Date.now(),
      })
    );

    return NextResponse.json({ configured: true, skills });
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

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase not configured", configured: false },
        { status: 503 }
      );
    }

    const body = await req.json();
    const { skills } = body as {
      skills: {
        id: string;
        name: string;
        description: string;
        instructions: string;
        createdAt?: number;
      }[];
    };

    if (!Array.isArray(skills)) {
      return NextResponse.json({ error: "skills array required" }, { status: 400 });
    }

    const sb = getPlatformSupabase()!;
    await sb.from("skills").delete().eq("user_id", userId);

    if (skills.length) {
      const rows = skills.map((s) => ({
        id: s.id,
        user_id: userId,
        name: s.name,
        description: s.description || "",
        instructions: s.instructions || "",
        created_at: s.createdAt
          ? new Date(s.createdAt).toISOString()
          : new Date().toISOString(),
      }));
      const { error } = await sb.from("skills").insert(rows);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true, configured: true });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 500 }
    );
  }
}
