import type { Metadata, Viewport } from "next";
import { Geist, JetBrains_Mono, Pixelify_Sans } from "next/font/google";
import { profile, site } from "@/data/portfolio";
import { themeBootScript } from "@/lib/theme";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });
/* Game UI font (amal chose Pixelify Sans, 2026-12-16): title screen, menus, dialogue, HUD. */
const pixelify = Pixelify_Sans({ subsets: ["latin"], variable: "--font-game", display: "swap" });

const title = `${profile.name} | ${profile.role}`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s | ${profile.name}` },
  description: profile.summary,
  keywords: [...site.keywords],
  authors: [{ name: profile.name, url: site.url }],
  creator: profile.name,
  alternates: { canonical: "/", languages: { en: "/", fr: "/fr" } },
  robots: { index: true, follow: true },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: profile.name,
    title,
    description: profile.headline,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title, description: profile.headline },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0E1113" },
    { media: "(prefers-color-scheme: light)", color: "#EDEAE4" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${jetbrains.variable} ${pixelify.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `${themeBootScript};var d=document.documentElement,p=location.pathname;if(p==="/fr"||p.indexOf("/fr/")===0)d.lang="fr";if((p==="/"||p==="/fr")&&!location.hash)d.setAttribute("data-exploring","")` }} />
      </head>
      <body className="bg-obsidian font-sans text-parchment">{children}</body>
    </html>
  );
}
