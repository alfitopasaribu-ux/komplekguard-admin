"use client";

import { Bell, BellOff, BellRing, RefreshCw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { device, disconnect, inbox } from "@/lib/inbox";

type Notice = {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};
type Mailbox = { userId: string; publicKey: string | null; items: Notice[] };

export default function NotificationBell() {
  const dialog = useRef<HTMLDialogElement>(null);
  const loading = useRef(false);
  const [box, setBox] = useState<Mailbox | null>(null);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const router = useRouter();
  const unread = box?.items.filter(n => !n.isRead).length ?? 0;

  const read = useCallback(async (id: string) => {
    try {
      const data = await inbox({ op: "read", id });
      setBox(prev => prev && ({ ...prev, items: prev.items.map(n =>
        n.id === id ? { ...n, isRead: true } : n) }));
      dialog.current?.close();
      if (data.alertId) router.push("/admin/alerts/" + encodeURIComponent(data.alertId));
    } catch {
      toast.error("Notifikasi tidak tersedia untuk akun ini.");
    }
  }, [router]);

  const refresh = useCallback(async (initial = false) => {
    if (loading.current) return;
    loading.current = true;
    try {
      const data: Mailbox = await inbox();
      setBox(data);
      if (initial) {
        const target = await device("take");
        if (target.id) await read(target.id);
      }
      const status = await device("status", data.publicKey || "", data.userId);
      setActive(!!status.active);
      setHint(status.error || (!data.publicKey ? "Notifikasi perangkat belum tersedia." : ""));
      if (initial && status.subscription && data.publicKey) {
        await inbox({ op: "bind", subscription: status.subscription });
      }
    } catch {
      setHint("Notifikasi belum dapat dimuat. Coba muat ulang.");
    } finally {
      loading.current = false;
    }
  }, [read]);

  useEffect(() => {
    void refresh(true);
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 40000);
    return () => clearInterval(timer);
  }, [refresh]);

  async function toggle() {
    if (busy || !box) return;
    setBusy(true);
    try {
      if (active) {
        await disconnect();
        setActive(false);
        setHint("Notifikasi perangkat dimatikan.");
      } else {
        if (!box.publicKey) return;
        const state = await device("enable", box.publicKey, box.userId);
        if (!state.subscription) {
          setHint(state.error || "Notifikasi belum aktif.");
          return;
        }
        try {
          await inbox({ op: "bind", subscription: state.subscription });
        } catch (err) {
          await device("off");
          throw err;
        }
        setActive(true);
        setHint("Notifikasi aktif untuk perangkat ini.");
      }
    } catch {
      setHint("Perubahan belum tersimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" aria-label={"Notifikasi, " + unread + " belum dibaca"}
        title="Notifikasi" aria-haspopup="dialog"
        onClick={() => { dialog.current?.showModal(); void refresh(); }}
        className="relative grid h-10 w-10 place-items-center rounded-xl border border-[#dbe9de] bg-[#f4f8f4] text-[#0e795f] hover:bg-[#e7f3e9] dark:border-[#3b4a58] dark:bg-[#22303d] dark:text-[#b6eace]">
        <Bell size={19} />
        {unread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-[#b93b30] px-1 text-center text-[11px] font-bold leading-5 text-white">{unread}</span>}
      </button>
      <dialog ref={dialog} aria-labelledby="kg-notices"
        className="m-auto max-h-[85dvh] w-[min(92vw,420px)] overflow-y-auto rounded-3xl bg-white p-5 text-[#153e32] shadow-2xl backdrop:bg-black/45 dark:bg-[#141d27] dark:text-white">
        <div className="flex items-center gap-1">
          <h2 id="kg-notices" className="mr-auto text-xl font-bold">Notifikasi</h2>
          <button type="button" aria-label="Muat ulang" className="rounded-xl p-3" onClick={() => void refresh()}><RefreshCw size={17} /></button>
          <button type="button" aria-label="Tutup" className="rounded-xl p-3" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm leading-5 opacity-80">Terima kabar laporan masuk di perangkat ini, termasuk saat tab ditutup.</p>
        <button type="button" disabled={busy || (!active && !box?.publicKey)}
          onClick={() => void toggle()}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#08765f] px-3 py-3 text-sm font-bold text-white disabled:opacity-50">
          {active ? <BellOff size={17}/> : <BellRing size={17}/>}
          {busy ? "Memproses…" : active ? "Nonaktifkan notifikasi" : "Aktifkan notifikasi"}
        </button>
        <p role="status" className="my-3 text-sm">{hint}</p>
        {box?.items.length === 0 && <p className="py-6 text-center text-sm opacity-80">Belum ada notifikasi.</p>}
        <ul>
          {box?.items.map(n => (
            <li key={n.id} className="border-t border-[#dbe9de] dark:border-[#374452]">
              <button type="button" onClick={() => void read(n.id)}
                className="flex w-full items-start gap-3 rounded-lg px-2 py-4 text-left hover:bg-[#087d65]/10">
                <span aria-label={n.isRead ? "Dibaca" : "Belum dibaca"}
                  className={"mt-1.5 h-2 w-2 shrink-0 rounded-full " + (n.isRead ? "bg-transparent" : "bg-emerald-500")}/>
                <span className="grid gap-1 text-sm">
                  <strong>{n.title}</strong>
                  <span>{n.message}</span>
                  <time dateTime={n.createdAt} className="text-xs opacity-75">
                    {new Date(n.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                  </time>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}
