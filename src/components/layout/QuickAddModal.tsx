"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { TransactionFormDialog } from "@/components/transactions/TransactionFormDialog";

const QuickAddContext = createContext<() => void>(() => {});
export const useQuickAdd = () => useContext(QuickAddContext);

const TYPING = "input, textarea, select, [contenteditable=true]";

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "n" || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if ((event.target as HTMLElement).closest?.(TYPING)) return;
      if (document.querySelector("[role=dialog], [role=alertdialog]")) return;
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <QuickAddContext.Provider value={() => setOpen(true)}>
      {children}
      <TransactionFormDialog draft={open ? { mode: "create" } : null} onClose={() => setOpen(false)} />
    </QuickAddContext.Provider>
  );
}
