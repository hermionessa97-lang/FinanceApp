"use client";

import { useTheme } from "next-themes";
import { useEffect } from "react";
import type { SettingsData } from "@/lib/api-types";
import { useApi } from "@/lib/client";

/** The saved setting wins over the browser's memory, e.g. after a restore. */
export function ThemeSync() {
  const saved = useApi<SettingsData>("/api/settings").data?.settings.theme;
  const { setTheme } = useTheme();
  useEffect(() => {
    if (saved) setTheme(saved);
    // setTheme changes identity on every theme change; only react to the saved value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);
  return null;
}
