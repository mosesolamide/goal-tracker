// Checks for due reminders every minute while the server is running.
import { runDueReminders } from "./reminders";

const store = globalThis as unknown as { __reminderTimer?: NodeJS.Timeout };

export function startScheduler() {
  clearInterval(store.__reminderTimer);
  let running = false;
  store.__reminderTimer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await runDueReminders();
    } catch (e) {
      console.error("[reminders] check failed:", e instanceof Error ? e.message : e);
    } finally {
      running = false;
    }
  }, 60_000);
}
