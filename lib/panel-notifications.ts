// Server only. The browser never receives the panel credential or selects the staff account.
import "server-only";

export async function panelNotifications(staffId: string, body?: Record<string, unknown>) {
  const key = process.env.KG_PANEL_PUSH_SECRET;
  if (!key || process.env.VERCEL_ENV === "preview") throw new Error("Panel offline");
  return fetch("https://komplek-guard-ai.vercel.app/api/notifications/panel", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "x-kg-panel-key": key,
      "x-kg-staff": staffId,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
}
