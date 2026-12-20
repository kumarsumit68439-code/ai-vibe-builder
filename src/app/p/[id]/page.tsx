import { headers } from "next/headers";

async function loadHtml(slug: string): Promise<string | null> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
    const proto = h.get("x-forwarded-proto") || "https";
    const res = await fetch(`${proto}://${host}/api/publish?slug=${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.html || null;
  } catch {
    return null;
  }
}

export default async function PublishedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const html = await loadHtml(id);

  if (!html) {
    return (
      <html>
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
          }}
        >
          <p>Published app not found or expired.</p>
        </body>
      </html>
    );
  }

  return (
    <iframe
      srcDoc={html}
      title="published"
      style={{ border: 0, width: "100%", height: "100vh", display: "block" }}
      sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
    />
  );
}
