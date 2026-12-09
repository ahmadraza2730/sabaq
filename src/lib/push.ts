import webpush from "web-push";

export const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY ?? "";

export function isPushEnabled() {
  return Boolean(VAPID_PUBLIC && VAPID_PRIVATE);
}

let ready = false;
function setup() {
  if (ready) return;
  webpush.setVapidDetails(`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@sabaq.app"}`, VAPID_PUBLIC, VAPID_PRIVATE);
  ready = true;
}

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushMessage = { title: string; body: string; url: string; tag?: string };

/** Sends one message. Returns "gone" when the phone has unsubscribed, so the row can be removed. */
export async function sendPush(target: PushTarget, message: PushMessage): Promise<"sent" | "gone" | "failed"> {
  setup();
  try {
    await webpush.sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(message),
      { TTL: 12 * 3600, urgency: "normal" },
    );
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    console.error("Push failed", status, error);
    return "failed";
  }
}
