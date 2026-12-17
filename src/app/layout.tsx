import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Toaster } from "@/components/toaster";
import { getTheme, THEME_COLOR } from "@/lib/theme";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Uni-Verse — Your Campus, Your Community", template: "%s · Uni-Verse" },
  description: "The verified student community for SRMIST: friends, seniors, mentors and campus guidance.",
  applicationName: "Uni-Verse",
  appleWebApp: { capable: true, title: "Uni-Verse", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};
export async function generateViewport(): Promise<Viewport> {
  return { themeColor: THEME_COLOR[await getTheme()], viewportFit: "cover", width: "device-width", initialScale: 1 };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await getTheme();
  return (
    <html lang="en" className={`${geist.variable} ${theme === "dark" ? "dark" : ""} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
