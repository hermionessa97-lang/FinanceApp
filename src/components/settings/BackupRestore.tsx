"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, type Confirmation } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/client";

export function BackupRestore() {
  const input = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);

  async function choose(file: File) {
    let backup: unknown;
    try {
      backup = JSON.parse(await file.text());
    } catch {
      toast.error("That file is not valid JSON");
      return;
    }
    setConfirm({
      title: "Replace all data with this backup?",
      description: `Everything now in the app is deleted and replaced by ${file.name}. Download a backup first if you want to keep it.`,
      actionLabel: "Replace all data",
      run: async () => {
        const result = await api<{ transactions: number; holdings: number }>("/api/backup/restore", "POST", backup);
        toast.success(`Restored ${result.transactions} transactions and ${result.holdings} holdings`);
        // Reload so theme, currency and forms all pick up the restored values.
        setTimeout(() => window.location.reload(), 1200);
      },
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data &amp; backup</CardTitle>
        <CardDescription>Your data lives only on this computer. Keep a copy somewhere else.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <a href="/api/transactions/export" download><Download /> Transactions CSV</a>
        </Button>
        <Button variant="outline" asChild>
          <a href="/api/backup" download><Download /> JSON backup</a>
        </Button>
        <Button variant="outline" onClick={() => input.current?.click()}><Upload /> Restore from backup</Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Backup file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void choose(file);
          }}
        />
      </CardContent>
      <ConfirmDialog value={confirm} onClose={() => setConfirm(null)} />
    </Card>
  );
}
