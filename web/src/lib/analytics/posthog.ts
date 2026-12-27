import posthog from "posthog-js";

/** Public by design: PostHog project tokens are sent by every browser. */
export const POSTHOG_PROJECT_TOKEN = "phc_puEEYnobbYrZKj635P6b5ocbU6mvYHdwDNBJTvnH2DHH";

/** First-party path that next.config.ts rewrites to PostHog's US ingestion. */
export const POSTHOG_PROXY_PATH = "/ph";

/**
 * The only custom events and properties whatson sends. Keeping them typed
 * stops free text from being sent by mistake.
 */
export interface AnalyticsEvents {
  venue_click: { venue_slug: string; guide: string; link: "map" | "source" | "website" };
  outbound_click: { activity_slug: string };
  calendar_added: { activity_slug: string };
  share: { path: string };
}

export function capture<Name extends keyof AnalyticsEvents>(
  name: Name,
  properties: AnalyticsEvents[Name],
): void {
  posthog.capture(name, properties);
}

/** Nothing is sent from administration pages, page views included. */
export function dropAdminEvents<Event>(
  event: Event | null,
  pathname: string = window.location.pathname,
): Event | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return event;
}
