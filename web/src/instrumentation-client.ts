import posthog from "posthog-js";

import {
  dropAdminEvents,
  POSTHOG_PROJECT_TOKEN,
  POSTHOG_PROXY_PATH,
} from "@/lib/analytics/posthog";

// Anonymous, cookie-free visitor analytics. See docs/analytics.md.
posthog.init(POSTHOG_PROJECT_TOKEN, {
  api_host: POSTHOG_PROXY_PATH,
  ui_host: "https://us.posthog.com",
  defaults: "2026-08-30",
  persistence: "localStorage",
  person_profiles: "always",
  respect_dnt: true,
  autocapture: false,
  capture_dead_clicks: false,
  capture_heatmaps: false,
  capture_performance: false,
  disable_session_recording: true,
  disable_surveys: true,
  before_send: (event) => dropAdminEvents(event),
});
