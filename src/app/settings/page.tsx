"use client";

import { CategoryManager } from "@/components/settings/CategoryManager";
import { PageHeader } from "@/components/shared/Page";

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-6">
        <CategoryManager />
      </div>
    </>
  );
}
