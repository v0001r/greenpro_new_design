"use client";

import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "react-hot-toast";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const resetKey = "gp_theme_reset_v1";
    if (typeof window === "undefined") return;
    // One-time cleanup of previously saved theme value.
    if (!localStorage.getItem(resetKey)) {
      localStorage.removeItem("theme");
      localStorage.setItem(resetKey, "1");
    }
    // Enforce light mode on load in case old dark class is already applied.
    localStorage.setItem("theme", "light");
    document.documentElement.classList.remove("dark");
    document.documentElement.classList.add("light");
  }, []);

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      forcedTheme="light"
      enableSystem={false}
    >
      {children}
      <Toaster
        position="top-right"
        containerStyle={{ zIndex: 99999 }}
        toastOptions={{
          style: {
            maxWidth: "min(28rem, calc(100vw - 2rem))",
            wordBreak: "break-word",
            overflowWrap: "anywhere",
            whiteSpace: "normal",
          },
        }}
      />
    </NextThemesProvider>
  );
}
