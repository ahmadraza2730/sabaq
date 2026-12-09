"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Notice = {
  id: number;
  kind: "due" | "overdue" | "event" | "tip" | "review" | "system";
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};

const POLL_MS = 5 * 60 * 1000;
const SEEN_KEY = "sabaq:notice-seen";
const ALERTS_KEY = "sabaq:notice-alerts";

function ago(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

const DOT: Record<Notice["kind"], string> = {
  due: "bg-hi",
  overdue: "bg-margin",
  event: "bg-ultra-2",
  tip: "bg-ok",
  review: "bg-ok",
  system: "bg-ink-soft",
};

function store(key: string, value?: string) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    /* storage blocked: alerts just repeat less smartly */
  }
  return null;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notice[]>([]);
  const [unread, setUnread] = useState(0);
  const [alerts, setAlerts] = useState<"off" | "on" | "blocked" | "unsupported">("off");
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { items: Notice[]; unread: number };
      setItems(data.items);
      setUnread(data.unread);
      // Browser alert for notices newer than the last one we showed.
      const seen = Number(store(SEEN_KEY) ?? 0);
      const fresh = data.items.filter((n) => !n.read && n.id > seen);
      if (fresh.length) {
        store(SEEN_KEY, String(Math.max(...fresh.map((n) => n.id))));
        if (
          seen > 0 &&
          typeof Notification !== "undefined" &&
          Notification.permission === "granted" &&
          store(ALERTS_KEY) === "on"
        ) {
          for (const n of fresh.slice(0, 3)) {
            new Notification(n.title, { body: n.body ?? undefined, icon: "/icon-192.png", tag: `sabaq-${n.id}` });
          }
        }
      }
    } catch {
      /* offline: try again next poll */
    }
  }, []);

  useEffect(() => {
    if (typeof Notification === "undefined") setAlerts("unsupported");
    else if (Notification.permission === "denied") setAlerts("blocked");
    else if (Notification.permission === "granted" && store(ALERTS_KEY) === "on") setAlerts("on");
    load();
    const timer = window.setInterval(load, POLL_MS);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function markAll() {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
    await fetch("/api/notifications", { method: "POST", body: JSON.stringify({}) });
  }

  async function markOne(id: number) {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
    await fetch("/api/notifications", { method: "POST", body: JSON.stringify({ ids: [id] }) });
  }

  async function toggleAlerts() {
    if (alerts === "on") {
      store(ALERTS_KEY, "off");
      setAlerts("off");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      store(ALERTS_KEY, "on");
      setAlerts("on");
      new Notification("Sabaq alerts are on", { body: "You will hear about due work while Sabaq is open.", icon: "/icon-192.png" });
    } else {
      setAlerts(permission === "denied" ? "blocked" : "off");
    }
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative grid size-9 place-items-center rounded-lg border border-rule bg-sheet hover:border-ultra"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-ultra),var(--color-ultra-2))] px-1 text-[11px] font-bold leading-5 text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="palette-panel absolute right-0 top-11 z-50 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-rule bg-sheet shadow-[0_20px_60px_-20px_color-mix(in_srgb,var(--color-ink)_45%,transparent)]">
          <div className="flex items-center justify-between border-b border-rule px-4 py-3">
            <p className="font-display font-bold">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-sm font-semibold text-ultra hover:underline">
                Mark all read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-soft">
              Nothing yet. Due work and upcoming events show up here.
            </p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((n) => {
                const inner = (
                  <>
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-rule" : DOT[n.kind]}`} />
                    <span className="min-w-0">
                      <span className={`block text-sm ${n.read ? "text-ink-soft" : "font-semibold"}`}>{n.title}</span>
                      {n.body && <span className="block text-xs text-ink-soft">{n.body}</span>}
                      <span className="block text-[11px] text-ink-soft">{ago(n.created_at)}</span>
                    </span>
                  </>
                );
                return (
                  <li key={n.id} className="border-b border-rule last:border-0">
                    {n.link ? (
                      <Link
                        href={n.link}
                        onClick={() => {
                          if (!n.read) markOne(n.id);
                          setOpen(false);
                        }}
                        className="flex gap-3 px-4 py-3 hover:bg-paper"
                      >
                        {inner}
                      </Link>
                    ) : (
                      <button type="button" onClick={() => markOne(n.id)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-paper">
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="border-t border-rule px-4 py-3 text-xs text-ink-soft">
            {alerts === "unsupported" ? (
              "This browser cannot show alerts."
            ) : alerts === "blocked" ? (
              "Alerts are blocked for Sabaq in your browser settings."
            ) : (
              <button type="button" onClick={toggleAlerts} className="font-semibold text-ink hover:text-ultra">
                {alerts === "on" ? "Turn off browser alerts" : "Turn on browser alerts while Sabaq is open"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
