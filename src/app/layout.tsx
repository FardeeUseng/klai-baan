import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { KlaiBaanProvider } from "@/components/providers/KlaiBaanProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "ใกล้บ้าน (KlaiBaan) — หาช่าง ซื้อของ ชุมชนใกล้บ้านคุณ",
  description:
    "แอปพลิเคชันบริการช่าง แรงงาน และตลาดชุมชนประจำอำเภอบ้านไร่ จ.อุทัยธานี หาช่างใกล้บ้าน สั่งของสดตลาดชุมชน และจัดการระบบแอดมิน",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d9488",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
        <KlaiBaanProvider>
          <AppShell>{children}</AppShell>
        </KlaiBaanProvider>
      </body>
    </html>
  );
}
