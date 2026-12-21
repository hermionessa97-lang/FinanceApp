"use client";

import { BackupRestore } from "@/components/settings/BackupRestore";
import { CategoryManager } from "@/components/settings/CategoryManager";
import { CurrencySettings } from "@/components/settings/CurrencySettings";
import { ProviderStatus } from "@/components/settings/ProviderStatus";
import { ErrorNote, PageHeader } from "@/components/shared/Page";
import { Skeleton } from "@/components/ui/skeleton";
import type { SettingsData } from "@/lib/api-types";
import { useApi } from "@/lib/client";

export default function SettingsPage() {
  const { data, error, reload } = useApi<SettingsData>("/api/settings");
  return (
    <>
      <PageHeader title="Settings" />
      {error && <ErrorNote message={error} onRetry={reload} />}
      <div className="grid grid-cols-1 gap-6">
        {data ? <CurrencySettings settings={data.settings} /> : <Skeleton className="h-48 w-full" />}
        <CategoryManager />
        {data && <ProviderStatus data={data} />}
        <BackupRestore />
      </div>
    </>
  );
}
