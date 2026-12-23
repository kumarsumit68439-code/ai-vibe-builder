import { headers } from "next/headers";

async function loadHtml(slug: string): Promise<{ html: string; name: string } | null> {
  try {
    const { getPlatformSupabase, isSupabaseConfigured } = await import("@/lib/supabase");
    if (isSupabaseConfigured()) {
      const sb = getPlatformSupabase()!;
      const { data } = await sb
        .from("published_apps")
        .select("html, name")
        .eq("slug", slug)
        .maybeSingle();
      if (data?.html) return { html: data.html, name: data.name || "App" };
    }
  } catch {}

  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
    const proto = h.get("x-forwarded-proto") || "https";
    const res = await fetch(`${proto}://${host}/api/publish?slug=${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      if (data.html) return { html: data.html, name: data.name || "App" };
    }
  } catch {}

  return null;
}

export default async function PublishedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await loadHtml(id);

  if (!result?.html) {
    return (
      <html lang="en">
        <body
          style={{
            margin: 0,
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#09090b",
            color: "#a1a1aa",
            fontFamily: "system-ui",
            padding: "1.5rem",
            textAlign: "center",
          }}
        >
          <div>
            <p style={{ color: "#fafafa", marginBottom: 8 }}>Published app not found</p>
            <p style={{ fontSize: 13, maxWidth: 360 }}>
              Link invalid hai, ya Supabase me published_apps table missing hai. Schema run karke Publish page se dubara publish karo.
            </p>
          </div>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
        <title>{result.name}</title>
      </head>
      <body style={{ margin: 0, padding: 0 }}>
        <iframe
          srcDoc={result.html}
          title={result.name}
          style={{ border: 0, width: "100%", height: "100vh", display: "block" }}
          sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
        />
      </body>
    </html>
  );
}
