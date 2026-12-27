// Phone and browser notifications (Web Push). No account or key to set up:
// the app makes its own signing keys once and keeps them in the database.
import { generateVAPIDKeys, sendNotification } from "web-push";
import { appUrl } from "./config";
import { query } from "./db";

export type PushMessage = { title: string; body: string; url: string };

async function vapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const read = () => query<{ value: { publicKey: string; privateKey: string } }>("SELECT value FROM app_secrets WHERE name = 'vapid'");
  let [row] = await read();
  if (!row) {
    // If two instances get here together, the first one's keys win.
    await query("INSERT INTO app_secrets (name, value) VALUES ('vapid', $1) ON CONFLICT DO NOTHING", [
      JSON.stringify(generateVAPIDKeys()),
    ]);
    [row] = await read();
  }
  return row.value;
}

export const pushPublicKey = async () => (await vapidKeys()).publicKey;

// Browsers choose this address, but a request could claim any. Only these push services
// are allowed, so nobody can make our server call an address of their choice.
const PUSH_HOSTS = ["fcm.googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com"];

export function isPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.port && PUSH_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Sends to every device this person turned on. Returns how many accepted it. */
export async function sendPush(userId: string, message: PushMessage): Promise<number> {
  const devices = await query<{ endpoint: string; p256dh: string; auth: string }>(
    "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1", [userId],
  );
  if (!devices.length) return 0;
  const keys = await vapidKeys();
  const subject = appUrl().startsWith("https://") ? appUrl() : "https://localhost";
  const results = await Promise.all(
    devices.map(async (d) => {
      try {
        await sendNotification(
          { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
          JSON.stringify(message),
          { vapidDetails: { subject, ...keys }, TTL: 24 * 3600, urgency: "high", timeout: 15_000 },
        );
        return true;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        // The app was removed or notifications were turned off on that device.
        if (status === 404 || status === 410) await query("DELETE FROM push_subscriptions WHERE endpoint = $1", [d.endpoint]);
        else console.error("[push] failed:", status ?? "", e instanceof Error ? e.message : e);
        return false;
      }
    }),
  );
  return results.filter(Boolean).length;
}
