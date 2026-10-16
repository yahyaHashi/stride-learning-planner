import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./dashboard.css";
import "./viewport.css";
import "./journey.css";
import "./dashboard-reference.css";
import "./planner.css";
import "./study.css";
import "./community.css";
import "./community-posts.css";
import "./community-resources.css";
import "./community-study-plan.css";
import "./community-management.css";
import "./rankings.css";
import "./account.css";
import "./settings.css";
import "./sidebar-collapse.css";
import "./mobile.css";
import "./courses-library.css";

const wordmarkFont = localFont({ src: "../public/fonts/DMSerifDisplay-Regular.ttf", weight: "400", display: "swap", preload: false, variable: "--font-stride-wordmark" });
const openSans = localFont({ src: "../public/fonts/OpenSans-Variable.ttf", weight: "300 800", display: "swap", variable: "--font-stride-open-sans" });

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export const metadata: Metadata = {
  title: { default: "Stride", template: "%s · Stride" },
  description: "Plan your learning, build a steady habit, and learn with your study circle.",
  robots: { index: false, follow: false },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${openSans.variable} ${wordmarkFont.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
