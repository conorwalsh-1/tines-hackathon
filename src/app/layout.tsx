import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";
import { ClientOnly } from "@/components/ClientOnly";

export const metadata: Metadata = {
  title: "headCount",
  description: "Invites that collect the money.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// <link> instead of next/font so builds don't need network access to Google Fonts.
const FONTS =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Mountains+of+Christmas:wght@700&family=Lora:wght@400;600&family=Playfair+Display:wght@500;700&family=Cormorant+Garamond:wght@500;700&family=Lato:wght@400;700&family=Fredoka:wght@500;700&family=Nunito:wght@400;700&display=swap";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body className="antialiased">
        <ToastProvider>
          <ClientOnly>{children}</ClientOnly>
        </ToastProvider>
      </body>
    </html>
  );
}
