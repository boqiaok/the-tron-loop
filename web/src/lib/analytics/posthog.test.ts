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

  it("Planner text is not sent", () => {
    // Type-checked by `next build`: planner_submitted accepts no properties.
    const sendTypedText = () =>
      // @ts-expect-error typed planner text must not be accepted
      capture("planner_submitted", { text: "free things with kids on Saturday" });
    expect(sendTypedText).toBeTypeOf("function");

    capture("planner_submitted");

    expect(posthogCapture).toHaveBeenCalledExactlyOnceWith("planner_submitted", {});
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
