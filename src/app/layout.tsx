import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { QuickAddProvider } from "@/components/layout/QuickAddModal";
import { Providers } from "@/components/layout/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ledger — Personal finance",
  description: "Local-first income, expense and portfolio tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* Extensions such as ColorZilla add attributes to <body> before React loads. */}
      <body suppressHydrationWarning>
        <Providers>
          <QuickAddProvider>
            <AppShell>{children}</AppShell>
          </QuickAddProvider>
        </Providers>
      </body>
    </html>
  );
}
