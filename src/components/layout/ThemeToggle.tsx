"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useMounted } from "@/lib/use-mounted";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";

const ORDER = ["light", "dark", "system"] as const;
const ICONS = { light: Sun, dark: Moon, system: Monitor };

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // The stored theme is unknown on the server; render "system" until mounted.
  const mounted = useMounted();
  const current = (mounted ? theme : "system") as (typeof ORDER)[number];
  const Icon = ICONS[current] ?? Monitor;
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        setTheme(next);
        // Best effort: the choice still applies in this browser if saving fails.
        void api("/api/settings", "PATCH", { theme: next }).catch(() => {});
      }}
      aria-label={`Theme: ${current}. Switch to ${next}`}
    >
      <Icon /> <span className="capitalize">{current}</span>
    </Button>
  );
}
