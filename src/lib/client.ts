"use client";

import { useCallback, useEffect, useState } from "react";

const CHANGED = "ledger:changed";

export async function api<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? `Request failed (${response.status})`);
  if (method !== "GET") window.dispatchEvent(new Event(CHANGED));
  return data as T;
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong";

/** Loads `url`, and loads it again after any successful write anywhere in the app. */
export function useApi<T>(url: string) {
  const [state, setState] = useState<{ data?: T; error?: string; url?: string }>({});
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    window.addEventListener(CHANGED, reload);
    return () => window.removeEventListener(CHANGED, reload);
  }, [reload]);

  useEffect(() => {
    let stale = false;
    api<T>(url).then(
      (data) => !stale && setState({ data, url }),
      (error) => !stale && setState((s) => ({ data: s.data, error: errorMessage(error), url })),
    );
    return () => {
      stale = true;
    };
  }, [url, version]);

  return { data: state.data, error: state.error, loading: state.url !== url, reload };
}
