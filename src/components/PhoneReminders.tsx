"use client";

import { useEffect, useState } from "react";

type State = "loading" | "unsupported" | "ios-install" | "blocked" | "off" | "on" | "working";

function keyBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Turns morning reminders on or off for this phone or computer. */
export function PhoneReminders({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("loading");
  const [note, setNote] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      let next: State;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !publicKey) {
        next = ios && !standalone ? "ios-install" : "unsupported";
      } else if (Notification.permission === "denied") {
        next = "blocked";
      } else {
        const reg = await navigator.serviceWorker.ready;
        next = (await reg.pushManager.getSubscription()) ? "on" : "off";
      }
      if (!cancelled) setState(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [publicKey]);

  async function turnOn() {
    setState("working");
    setNote("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
      const res = await fetch("/api/push", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not save");
      await fetch("/api/push/test", { method: "POST" });
      setState("on");
      setNote("Done. A test reminder is on its way.");
    } catch (error) {
      setState("off");
      setNote(error instanceof Error ? error.message : "Could not turn reminders on.");
    }
  }

  async function turnOff() {
    setState("working");
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
      await sub.unsubscribe();
    }
    setState("off");
    setNote("Reminders are off on this device.");
  }

  return (
    <div className="sheet sheet-tight p-5 text-sm">
      <h2 className="font-display text-xl font-bold">Phone reminders</h2>
      <p className="mt-1 text-ink-soft">A note each morning when work is due that day or a paper is two days away.</p>
      <div className="mt-3">
        {state === "loading" && <p className="text-ink-soft">Checking this device…</p>}
        {state === "unsupported" && <p className="text-ink-soft">This browser cannot show reminders. Try Chrome, Edge or Firefox.</p>}
        {state === "ios-install" && (
          <p className="text-ink-soft">
            On iPhone, add Sabaq to your Home Screen first (Share, then Add to Home Screen), open it from there and come back here.
          </p>
        )}
        {state === "blocked" && (
          <p className="text-ink-soft">Notifications are blocked for Sabaq. Allow them in your browser&apos;s site settings, then reload.</p>
        )}
        {(state === "off" || state === "working") && (
          <button type="button" onClick={turnOn} disabled={state === "working"} className="btn">
            {state === "working" ? "Turning on…" : "Turn on reminders"}
          </button>
        )}
        {state === "on" && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-ok">On for this device</span>
            <button type="button" onClick={turnOff} className="btn btn-quiet h-9 px-3 py-0 text-sm">
              Turn off
            </button>
          </div>
        )}
        {note && <p className="mt-2 text-ink-soft">{note}</p>}
      </div>
    </div>
  );
}
