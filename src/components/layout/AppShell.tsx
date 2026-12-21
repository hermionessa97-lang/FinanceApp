"use client";

import { Plus, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQuickAdd } from "./QuickAddModal";
import { NAV_ITEMS } from "./nav";
import { ThemeToggle } from "./ThemeToggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const quickAdd = useQuickAdd();
  const brand = (
    <Link href="/" className="flex items-center gap-2 font-semibold">
      <Wallet className="size-5" aria-hidden /> Ledger
    </Link>
  );

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-1 border-r bg-sidebar p-4 md:flex">
        <div className="mb-4 px-2">{brand}</div>
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                pathname === href && "bg-sidebar-accent font-medium text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </Link>
          ))}
        </nav>
        <Button className="mt-4" size="lg" onClick={quickAdd}>
          <Plus /> Quick Add
          <kbd className="ml-auto rounded border border-primary-foreground/30 px-1.5 text-xs">N</kbd>
        </Button>
        <div className="mt-auto">
          <ThemeToggle />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 md:hidden">
        {brand}
        <ThemeToggle />
      </header>

      <main className="px-4 pt-6 pb-28 md:ml-60 md:px-8 md:pb-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      <Button
        size="icon"
        className="fixed right-4 bottom-20 z-40 size-14 rounded-full shadow-lg md:hidden"
        aria-label="Quick add"
        onClick={quickAdd}
      >
        <Plus className="size-6" />
      </Button>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background md:hidden">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={cn(
              "flex flex-col items-center gap-1 py-2 text-[11px] text-muted-foreground",
              pathname === href && "font-medium text-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden /> {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
