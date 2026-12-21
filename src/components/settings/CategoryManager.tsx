"use client";

import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CATEGORY_ICONS, CategoryIcon } from "@/components/shared/CategoryIcon";
import { ConfirmDialog, type Confirmation } from "@/components/shared/ConfirmDialog";
import { Field, FormDialog } from "@/components/shared/FormDialog";
import { ErrorNote } from "@/components/shared/Page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Category } from "@/lib/api-types";
import { api, errorMessage, useApi } from "@/lib/client";
import { cn } from "@/lib/utils";

const SWATCHES = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#3b82f6", "#ef4444", "#ec4899", "#14b8a6", "#64748b"];

type Editing = { type: "income" | "expense"; category?: Category };

export function CategoryManager() {
  const { data = [], error, reload } = useApi<Category[]>("/api/categories?includeArchived=true");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);

  const toggleArchive = (c: Category) =>
    api(`/api/categories/${c.id}`, "PATCH", { isArchived: !c.isArchived })
      .then(() => toast.success(c.isArchived ? "Category restored" : "Category archived"))
      .catch((e) => toast.error(errorMessage(e)));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Categories</CardTitle>
      </CardHeader>
      <CardContent>
        {error && <ErrorNote message={error} onRetry={reload} />}
        <Tabs defaultValue="expense">
          <TabsList>
            <TabsTrigger value="expense">Expense</TabsTrigger>
            <TabsTrigger value="income">Income</TabsTrigger>
          </TabsList>
          {(["expense", "income"] as const).map((type) => (
            <TabsContent key={type} value={type}>
              <ul className="divide-y">
                {data.filter((c) => c.type === type).map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-2">
                    <span className="flex size-8 items-center justify-center rounded-lg border" style={{ color: c.color }}>
                      <CategoryIcon name={c.icon} className="size-4" />
                    </span>
                    <span className={cn("flex-1 text-sm", c.isArchived && "text-muted-foreground line-through")}>{c.name}</span>
                    {c.isSubscription && <Badge variant="secondary">Subscription</Badge>}
                    {c.isArchived && <Badge variant="outline">Archived</Badge>}
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${c.name}`} onClick={() => setEditing({ type, category: c })}><Pencil /></Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`${c.isArchived ? "Restore" : "Archive"} ${c.name}`} onClick={() => toggleArchive(c)}>
                      {c.isArchived ? <ArchiveRestore /> : <Archive />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${c.name}`}
                      onClick={() =>
                        setConfirm({
                          title: `Delete "${c.name}"?`,
                          description: "Only unused categories can be deleted. Used ones can be archived.",
                          actionLabel: "Delete",
                          run: async () => {
                            await api(`/api/categories/${c.id}`, "DELETE");
                            toast.success("Category deleted");
                          },
                        })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
              <Button className="mt-3" variant="outline" onClick={() => setEditing({ type })}>
                <Plus /> Add {type} category
              </Button>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
      {editing && <CategoryForm editing={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog value={confirm} onClose={() => setConfirm(null)} />
    </Card>
  );
}

function CategoryForm({ editing: { type, category }, onClose }: { editing: Editing; onClose: () => void }) {
  const [form, setForm] = useState({
    name: category?.name ?? "",
    color: category?.color ?? SWATCHES[0],
    icon: category?.icon ?? "tag",
    isSubscription: category?.isSubscription ?? false,
  });

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={category ? "Edit category" : `Add ${type} category`}
      submitLabel={category ? "Save changes" : "Add"}
      onSubmit={async () => {
        if (category) await api(`/api/categories/${category.id}`, "PATCH", form);
        else await api("/api/categories", "POST", { ...form, type });
        toast.success("Category saved");
      }}
    >
      <Field label="Name" htmlFor="cat-name">
        <Input id="cat-name" autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </Field>
      <Field label="Color" htmlFor="cat-color">
        <div className="flex flex-wrap items-center gap-2">
          {SWATCHES.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Use color ${color}`}
              aria-pressed={form.color === color}
              className="size-6 rounded-full aria-pressed:ring-2 aria-pressed:ring-ring aria-pressed:ring-offset-2 aria-pressed:ring-offset-background"
              style={{ background: color }}
              onClick={() => setForm({ ...form, color })}
            />
          ))}
          <input id="cat-color" type="color" className="h-7 w-10" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
        </div>
      </Field>
      <Field label="Icon" htmlFor="cat-icon">
        <div id="cat-icon" className="flex flex-wrap gap-1">
          {Object.keys(CATEGORY_ICONS).map((icon) => (
            <button
              key={icon}
              type="button"
              aria-label={icon}
              aria-pressed={form.icon === icon}
              className="flex size-8 items-center justify-center rounded-lg border aria-pressed:border-primary aria-pressed:bg-muted"
              onClick={() => setForm({ ...form, icon })}
            >
              <CategoryIcon name={icon} className="size-4" />
            </button>
          ))}
        </div>
      </Field>
      {type === "expense" && (
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={form.isSubscription} onCheckedChange={(isSubscription) => setForm({ ...form, isSubscription })} />
          Counts as a subscription
        </label>
      )}
    </FormDialog>
  );
}
