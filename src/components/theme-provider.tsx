"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/** Follows the iPhone / system appearance (light or dark) by toggling the `.dark` class. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
