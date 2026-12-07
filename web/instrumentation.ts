import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import type { Logger } from "@opentelemetry/api-logs";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { resourceFromAttributes } from "@opentelemetry/resources";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

let hasWarnedMissingConfiguration = false;

export const loggerProvider =
  token && host
    ? new LoggerProvider({
        resource: resourceFromAttributes({
          "service.name": "the-tron-loop-web",
        }),
        processors: [
          new BatchLogRecordProcessor(
            new OTLPLogExporter({
              url: `${host.replace(/\/$/, "")}/i/v1/logs`,
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            }),
          ),
        ],
      })
    : null;

let posthogLogger: Logger | null = null;

/**
 * Returns the dedicated logger used only for PostHog log capture added here.
 * Existing application loggers deliberately remain on their current outputs.
 */
export function getPostHogLogger(): Logger | null {
  if (!loggerProvider) {
    if (!hasWarnedMissingConfiguration && process.env.NODE_ENV !== "production") {
      hasWarnedMissingConfiguration = true;
      const missingVariable = token
        ? "NEXT_PUBLIC_POSTHOG_HOST"
        : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
      console.warn(
        `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
      );
    }
    return null;
  }

  posthogLogger ??= loggerProvider.getLogger("posthog.weekly-picks");
  return posthogLogger;
}

export function register() {
  // This route uses Node APIs; do not initialize the exporter for Edge runtime.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    getPostHogLogger();
  }
}
