import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { getAppConfig } from "@/lib/config";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "COGNNA — AI-Powered Security Operations",
  description:
    "Experience AI-powered security operations instantly. Explore threats, compliance gaps, and executive insights in a personalized demo environment.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Fetch theme server-side; inject as CSS variables so all client pages pick them up
  const config = await getAppConfig();
  const { primaryColor, primaryMidColor, primaryLightColor, secondaryColor } = config.theme;

  const themeStyle = `
    :root {
      --primary: ${primaryColor};
      --primary-mid: ${primaryMidColor};
      --primary-light: ${primaryLightColor};
      --secondary: ${secondaryColor};
    }
  `;

  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeStyle }} />
      </head>
      <body className="min-h-full flex flex-col bg-[#080c14] text-slate-100">
        {children}
      </body>
    </html>
  );
}
