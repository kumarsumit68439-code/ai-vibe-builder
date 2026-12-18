"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Sparkles,
  User,
  Mail,
  LogOut,
  ArrowLeft,
  Shield,
} from "lucide-react";

export default function AccountPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (session?.user?.name) {
      setDisplayName(session.user.name);
    }
  }, [session]);

  if (status === "loading" || !session?.user) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-zinc-950 text-zinc-400">
        Loading...
      </div>
    );
  }

  const user = session.user;

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-100 safe-area">
      <header className="h-12 border-b border-zinc-800 flex items-center gap-3 px-4">
        <button
          onClick={() => router.push("/")}
          className="p-2 -ml-2 rounded-lg text-zinc-400 hover:bg-zinc-800"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-medium text-sm">Account</span>
      </header>

      <div className="max-w-md mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center overflow-hidden">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt="" className="w-full h-full object-cover" />
            ) : (
              <User className="w-10 h-10 text-emerald-400" />
            )}
          </div>
          <h1 className="mt-3 text-lg font-semibold">{user.name || "User"}</h1>
          <p className="text-sm text-zinc-500">{user.email}</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl divide-y divide-zinc-800">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <User className="w-4 h-4 text-zinc-500 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-zinc-500">Name</p>
              <p className="text-sm truncate">{user.name || "—"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <Mail className="w-4 h-4 text-zinc-500 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-zinc-500">Email</p>
              <p className="text-sm truncate">{user.email || "—"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <Shield className="w-4 h-4 text-zinc-500 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-zinc-500">User ID</p>
              <p className="text-xs font-mono text-zinc-400 truncate">
                {(user as { id?: string }).id || "—"}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <p className="text-sm font-medium">Display name</p>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            placeholder="Your name"
          />
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full h-11 rounded-xl border border-red-500/40 text-red-400 text-sm font-medium flex items-center justify-center gap-2 hover:bg-red-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>

        <button
          onClick={() => router.push("/")}
          className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          Back to Builder
        </button>
      </div>
    </div>
  );
}
