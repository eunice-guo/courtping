import type { Metadata, Viewport } from "next";
import { EB_Garamond } from "next/font/google";
import "./globals.css";
import "leaflet/dist/leaflet.css";

const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "CourtPing",
  description: "Tennis court check-in — track every session, zero effort.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "CourtPing", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#10b981",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${garamond.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#FAFAFA]">{children}</body>
    </html>
  );
}
