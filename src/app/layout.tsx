import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SessionProvider } from "@/components/SessionProvider";

export const metadata: Metadata = {
  title: "AI Vibe Builder",
  description: "Open-source AI App Builder — chat, preview, code & backend connectors",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AI Vibe Builder",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0a0a0b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full antialiased overflow-hidden touch-pan-y overscroll-none">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
