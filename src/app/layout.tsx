import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import tokens from "../../design/tokens.json";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

// Families must match design/tokens.json `font` (checked by tokens.test.ts).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: tokens.themes.light.color.background.$value },
    { media: "(prefers-color-scheme: dark)", color: tokens.themes.dark.color.background.$value },
  ],
};

export const metadata: Metadata = {
  title: "Lifestyle Platform",
  description: "Food, shopping, finance and travel in one place.",
  // iPhone: installed from Safari's "Add to Home Screen", it opens like an app and can receive push (iOS 16.4+).
  appleWebApp: { capable: true, title: "Lifestyle", statusBarStyle: "black-translucent" },
  icons: { apple: "/brand/icon-192.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning // data-theme is set by THEME_SCRIPT before React hydrates
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
