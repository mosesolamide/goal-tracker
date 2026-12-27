// Change the app name here and it updates everywhere.
export const APP_NAME = "Goal Tracker";
export const APP_TAGLINE = "Turn your goals into reminders that work";

// Upload rules shown to the user and checked in the dropzone and on the server.
export const MAX_UPLOAD_MB = 10;

export const SESSION_COOKIE = "goal_tracker_session";

/** The site's public address, used for links in emails. Pxxl sets PXXL_APP_HOST by itself. */
export function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  if (process.env.PXXL_APP_HOST) return `https://${process.env.PXXL_APP_HOST}`;
  return "http://localhost:3000";
}
