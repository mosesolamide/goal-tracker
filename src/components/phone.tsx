"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BellIcon, CheckCircleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { disablePush, enablePush, logOut, sendTestPush } from "@/lib/actions";

/* ---------- Installing the app ---------- */

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };

// Chrome sends this once per page load, often before the button is on screen, so keep it here.
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();
function setInstallEvent(e: InstallEvent | null) {
  installEvent = e;
  listeners.forEach((l) => l());
}
function subscribeInstall(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** Runs on every page: turns on the service worker and remembers the install prompt. */
export function PhoneSetup() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch((e) => console.error("Service worker:", e));
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

/* ---------- Notifications ---------- */

const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function currentSubscription() {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

type Device = { supported: boolean; ios: boolean; installed: boolean; blocked: boolean; on: boolean };

export function PhoneCard({ publicKey, endpoints }: { publicKey: string; endpoints: string[] }) {
  const toast = useToast();
  const canInstall = useSyncExternalStore(subscribeInstall, () => installEvent !== null, () => false);
  const [device, setDevice] = useState<Device | null>(null);
  const [busy, setBusy] = useState<"toggle" | "test" | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const subscription = await currentSubscription().catch(() => null);
      if (!active) return;
      setDevice({
        supported: pushSupported(),
        // iPads say they're Macs, but only iPads have a touch screen.
        ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
        installed: window.matchMedia("(display-mode: standalone)").matches,
        blocked: pushSupported() && Notification.permission === "denied",
        // The server forgets a device once it stops accepting notifications.
        on: subscription !== null && endpoints.includes(subscription.endpoint),
      });
    })();
    return () => {
      active = false;
    };
  }, [endpoints]);

  const patch = (p: Partial<Device>) => setDevice((d) => d && { ...d, ...p });

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    setInstallEvent(null); // It only works once.
    if (outcome === "accepted") toast("App installed. Look for it on your home screen.");
  }

  async function turnOn() {
    setBusy("toggle");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        patch({ blocked: permission === "denied" });
        toast("Notifications weren't allowed, so they're still off.", "error");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      // Start fresh, in case an old one was made with a different key.
      await (await registration.pushManager.getSubscription())?.unsubscribe();
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
      const { endpoint, keys } = subscription.toJSON();
      const result = await enablePush({ endpoint: endpoint ?? "", p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" });
      if (!result.ok) {
        await subscription.unsubscribe();
        toast(result.error, "error");
        return;
      }
      patch({ on: true });
      toast("Notifications are on for this device.");
    } catch (e) {
      console.error(e);
      toast("We couldn't turn on notifications. Check your connection and try again.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function turnOff() {
    setBusy("toggle");
    try {
      const subscription = await currentSubscription();
      if (subscription) {
        const result = await disablePush(subscription.endpoint);
        if (!result.ok) {
          toast(result.error, "error");
          return;
        }
        await subscription.unsubscribe();
      }
      patch({ on: false });
      toast("Notifications are off for this device.");
    } catch (e) {
      console.error(e);
      toast("We couldn't turn off notifications. Try again.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function test() {
    setBusy("test");
    const result = await sendTestPush();
    setBusy(null);
    toast(result.ok ? "Sent. It should pop up in a few seconds." : result.error, result.ok ? "success" : "error");
  }

  return (
    <Card className="mt-6 p-5 sm:p-6">
      <SectionTitle>On your phone</SectionTitle>
      <p className="-mt-1 mb-4 text-ink-muted">Install the app and get your reminders as notifications too.</p>

      {device && (
        <div className="space-y-4">
          {!device.installed && device.ios && (
            <ol className="list-decimal space-y-1 rounded-lg bg-subtle p-4 pl-9 text-sm">
              <li>Open this page in Safari and tap the Share button.</li>
              <li>Tap &ldquo;Add to Home Screen&rdquo;, then &ldquo;Add&rdquo;.</li>
              <li>Open the app from your home screen and come back to Reminders to turn on notifications.</li>
            </ol>
          )}
          {!device.installed && !device.ios && !canInstall && (
            <p className="rounded-lg bg-subtle p-4 text-sm">
              To install on Android, open this page in Chrome, tap the menu (⋮), then &ldquo;Add to home screen&rdquo; or
              &ldquo;Install app&rdquo;.
            </p>
          )}
          {device.blocked && (
            <p className="rounded-lg bg-warning-soft p-4 text-sm font-medium text-warning">
              Notifications are blocked. Allow them for this site in your browser or phone settings, then reload this page.
            </p>
          )}
          {!device.supported && !device.ios && (
            <p className="text-sm text-ink-muted">This browser can&apos;t show notifications. Try Chrome.</p>
          )}
          {device.on && (
            <p className="flex items-center gap-2 text-sm font-semibold text-success">
              <CheckCircleIcon size={18} /> Notifications are on for this device
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            {canInstall && <Button onClick={install}>Install app</Button>}
            {device.supported && !device.blocked && !device.on && (
              <Button variant={canInstall ? "secondary" : "primary"} icon={<BellIcon size={18} />} loading={busy === "toggle"} onClick={turnOn}>
                Turn on notifications
              </Button>
            )}
            {device.on && (
              <>
                <Button variant="secondary" icon={<BellIcon size={18} />} loading={busy === "test"} disabled={busy !== null} onClick={test}>
                  Send a test
                </Button>
                <Button variant="ghost" loading={busy === "toggle"} disabled={busy !== null} onClick={turnOff}>
                  Turn off
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

/** Stops notifications on this device first, so the next person to use it doesn't see them. */
export function LogOutButton() {
  async function onLogOut() {
    const subscription = await currentSubscription().catch(() => null);
    await subscription?.unsubscribe().catch(() => {});
    await logOut(subscription?.endpoint);
  }
  return (
    <form action={onLogOut}>
      <Button type="submit" variant="secondary">
        Log out
      </Button>
    </form>
  );
}
