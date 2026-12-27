import posthog from "posthog-js";

/** Public by design: PostHog project tokens are sent by every browser. */
export const POSTHOG_PROJECT_TOKEN = "phc_puEEYnobbYrZKj635P6b5ocbU6mvYHdwDNBJTvnH2DHH";

/** First-party path that next.config.ts rewrites to PostHog's US ingestion. */
export const POSTHOG_PROXY_PATH = "/ph";

/**
 * The only custom events and properties whatson sends. Keeping them typed
 * stops free text, such as a planner request, from being sent by mistake.
 */
export interface AnalyticsEvents {
  venue_click: { venue_slug: string; guide: string; link: "map" | "source" | "website" };
  outbound_click: { activity_slug: string };
  calendar_added: { source: "activity"; activity_slug: string } | { source: "plan" };
  share: { path: string };
  planner_submitted: Record<string, never>;
  plan_built: { stops: number };
}

type EventArgs<Name extends keyof AnalyticsEvents> =
  AnalyticsEvents[Name] extends Record<string, never> ? [] : [AnalyticsEvents[Name]];

export function capture<Name extends keyof AnalyticsEvents>(
  name: Name,
  ...args: EventArgs<Name>
): void {
  posthog.capture(name, args[0] ?? {});
}

/** Nothing is sent from administration pages, page views included. */
export function dropAdminEvents<Event>(
  event: Event | null,
  pathname: string = window.location.pathname,
): Event | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return event;
}
