import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPlatformSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { getUserSecrets, setUserSecrets } from "@/lib/server-store";
import { v4 as uuidv4 } from "uuid";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const userId = (session.user as { id?: string }).id || session.user.email || "";

  if (isSupabaseConfigured()) {
    const sb = getPlatformSupabase()!;
    const { data, error } = await sb
      .from("env_secrets")
      .select("id, key_name, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({
      secrets: (data || []).map((r) => ({
        id: r.id,
        key: r.key_name,
        createdAt: r.created_at,
      })),
    });
  }

  const mem = getUserSecrets(userId).envSecrets || {};
  return NextResponse.json({
    secrets: Object.keys(mem).map((k) => ({ id: k, key: k, createdAt: null })),
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const userId = (session.user as { id?: string }).id || session.user.email || "";
  const body = await req.json();
  const key = String(body.key || "").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
  const value = String(body.value || "");
  if (!key || !value) return NextResponse.json({ error: "key and value required" }, { status: 400 });

  if (isSupabaseConfigured()) {
    const sb = getPlatformSupabase()!;
    const id = uuidv4();
    await sb.from("env_secrets").delete().eq("user_id", userId).eq("key_name", key);
    const { error } = await sb.from("env_secrets").insert({
      id,
      user_id: userId,
      key_name: key,
      key_value: value,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, key });
  }

  const current = getUserSecrets(userId).envSecrets || {};
  setUserSecrets(userId, { envSecrets: { ...current, [key]: value } });
  return NextResponse.json({ ok: true, key });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const userId = (session.user as { id?: string }).id || session.user.email || "";
  const key = new URL(req.url).searchParams.get("key");
  if (!key) return NextResponse.json({ error: "key required" }, { status: 400 });

  if (isSupabaseConfigured()) {
    const sb = getPlatformSupabase()!;
    await sb.from("env_secrets").delete().eq("user_id", userId).eq("key_name", key);
    return NextResponse.json({ ok: true });
  }
  const current = { ...(getUserSecrets(userId).envSecrets || {}) };
  delete current[key];
  setUserSecrets(userId, { envSecrets: current });
  return NextResponse.json({ ok: true });
}
