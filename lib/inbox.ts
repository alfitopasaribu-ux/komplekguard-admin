"use client";

import "./browser-push";

declare global {
  interface Window {
    kgPush: (action: string, key: string, user: string) => Promise<string>;
  }
}

type BrowserState = {
  active?: boolean;
  error?: string;
  subscription?: PushSubscriptionJSON;
  endpoint?: string;
  id?: string;
};
export async function device(action: string, key = "", user = ""): Promise<BrowserState> {
  return JSON.parse(await window.kgPush(action, key, user));
}

export async function inbox(body?: Record<string, unknown>) {
  const result = await fetch("/api/notifications", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(14000),
  });
  const data = await result.json();
  if (!result.ok || !data.success) throw new Error("Notifikasi tidak tersedia");
  return data.data;
}

export async function disconnect() {
  const state = await device("off");
  if (state.error) throw new Error(state.error);
  if (state.endpoint) await inbox({ op: "unbind", endpoint: state.endpoint });
}

export async function stopOnLogout() {
  await Promise.race([
    disconnect().catch(() => undefined),
    new Promise(resolve => setTimeout(resolve, 3000)),
  ]);
}
