"use client";

import type { Settings } from "@/lib/api-types";
import { useApi } from "@/lib/client";

export function useCurrency(): string {
  return useApi<{ settings: Settings }>("/api/settings").data?.settings.baseCurrency ?? "USD";
}
