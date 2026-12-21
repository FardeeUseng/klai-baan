import type { Metadata, Viewport } from "next";

import type { LiveSupabaseSnapshot } from "@/app/actions/klaibaan";
import { fetchLiveSupabaseStateAction } from "@/app/actions/klaibaan";

import { AppShell } from "@/components/layout/AppShell";
import { KlaiBaanProvider } from "@/components/providers/KlaiBaanProvider";

import type { AuthUserInfo } from "@/lib/auth";
import { getMetadataBaseUrl } from "@/lib/site";
import { getCurrentAuthUser } from "@/lib/supabase/auth";

import "./globals.css";

export const dynamic = "force-dynamic";

const DEFAULT_TITLE =
  "ใกล้บ้าน (KlaiBaan) — รวมช่างชุมชนและตลาดของกิน อ.แว้ง จ.นราธิวาส";
const DEFAULT_DESCRIPTION =
  "แพลตฟอร์มรวมช่างฝีมือ บริการชุมชน และตลาดอาหารพื้นบ้าน อ.แว้ง จ.นราธิวาส สั่งง่าย รวมรอบส่ง ตรวจสอบสถานะว่างได้แบบเรียลไทม์";

export const metadata: Metadata = {
  metadataBase: new URL(getMetadataBaseUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | ใกล้บ้าน",
  },
  description: DEFAULT_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: "ใกล้บ้าน (KlaiBaan)",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: "/og-default.jpg",
        width: 1200,
        height: 630,
        alt: DEFAULT_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: ["/og-default.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d9488",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialSupabaseSnapshot: LiveSupabaseSnapshot | null = null;
  let initialAuthUser: AuthUserInfo | null = null;

  try {
    const result = await fetchLiveSupabaseStateAction();
    if (result.ok && result.mode === "supabase" && result.data) {
      initialSupabaseSnapshot = result.data;
    }
  } catch {
    initialSupabaseSnapshot = null;
  }

  try {
    initialAuthUser = await getCurrentAuthUser();
  } catch {
    initialAuthUser = null;
  }

  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="antialiased">
        <KlaiBaanProvider
          initialSupabaseSnapshot={initialSupabaseSnapshot}
          initialAuthUser={initialAuthUser}
        >
          <AppShell>{children}</AppShell>
        </KlaiBaanProvider>
      </body>
    </html>
  );
}
