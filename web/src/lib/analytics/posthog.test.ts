import { beforeEach, describe, expect, it, vi } from "vitest";

const posthogCapture = vi.hoisted(() => vi.fn());
vi.mock("posthog-js", () => ({ default: { capture: posthogCapture } }));

import { capture, dropAdminEvents } from "./posthog";

describe("dropAdminEvents", () => {
  const event = { event: "$pageview", properties: {} };

  it("Admin page", () => {
    expect(dropAdminEvents(event, "/admin/review")).toBeNull();
    expect(dropAdminEvents(event, "/admin")).toBeNull();
    expect(dropAdminEvents(event, "/whats-on")).toBe(event);
  });

  it("keeps public paths that only start with the same letters", () => {
    expect(dropAdminEvents(event, "/administrators-guide")).toBe(event);
  });
});

describe("capture", () => {
  beforeEach(() => posthogCapture.mockClear());

  it("Share carries only the path", () => {
    // Type-checked by `next build`: share accepts `path` and nothing else.
    const sendFreeText = () =>
      // @ts-expect-error free text must not be accepted
      capture("share", { path: "/activities/night-market", text: "see you there" });
    expect(sendFreeText).toBeTypeOf("function");

    capture("share", { path: "/activities/night-market" });

    expect(posthogCapture).toHaveBeenCalledExactlyOnceWith("share", {
      path: "/activities/night-market",
    });
  });

  it("sends an activity event with its slug", () => {
    capture("outbound_click", { activity_slug: "night-market" });

    expect(posthogCapture).toHaveBeenCalledWith("outbound_click", {
      activity_slug: "night-market",
    });
  });

  it("sends a venue click with exactly its three properties", () => {
    capture("venue_click", {
      venue_slug: "rocket-coffee-roasters",
      guide: "coffee",
      link: "map",
    });

    expect(posthogCapture).toHaveBeenCalledExactlyOnceWith("venue_click", {
      venue_slug: "rocket-coffee-roasters",
      guide: "coffee",
      link: "map",
    });
  });
});
