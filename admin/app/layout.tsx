import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Rubik } from "next/font/google";
import { ApiAuthProvider } from "@/components/providers/ApiAuthProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-urn-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GreenPro Admin",
  description: "GreenPro Admin Dashboard",
  icons: {
    icon: "/admin/favicon.ico",
    shortcut: "/admin/favicon.ico",
    apple: "/admin/favicon.ico",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
} as const;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="min-w-0">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${rubik.variable} ${inter.variable} min-w-0 font-sans antialiased bg-gray-50 text-gray-900`}
      >
        <ThemeProvider>
          <ApiAuthProvider>{children}</ApiAuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
