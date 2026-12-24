/*
 * ABSOLUTE BEGINNER GUIDE
 * File: app/layout.tsx
 *
 * Read the imports to see what this file uses. Read the exports to see what other
 * files are allowed to use from it.
 */
/** Root HTML document shared by every page in the application. */
// This imports TypeScript descriptions only; they are removed from the browser build.
import type { Metadata } from "next";
// This imports a component, hook, icon, type, or helper used in this file.
import "./globals.css";

// Global page metadata and the small browser icon used by every tab.
export const metadata: Metadata = {
  title: "VGC Tape Measure",
  description: "Build, check, and measure Pokémon Champions VGC teams.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

// Wraps all routes with the shared stylesheet and document language.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Return the JSX below. React converts this description into the visible interface.
  return (
    <html lang="en">
      {/* Render the body component and pass the listed values through props. */}
      <body className="antialiased">{children}</body>
    </html>
  );
}
