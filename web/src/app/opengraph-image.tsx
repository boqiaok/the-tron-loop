import { ImageResponse } from "next/og";

import { SITE_NAME } from "@/lib/site";

export const alt = "whatson: what’s on in Hamilton this week";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The preview shown when a page is shared without a photo of its own. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#F4F2EE",
          color: "#17181B",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>
            What’s on in Hamilton
          </div>
          <div style={{ display: "flex", fontSize: 38, color: "#4B4E55" }}>
            Events this week · English groups · Where to eat
          </div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["#E9843A", "#2A6FDB", "#1F8A70", "#D6336C"].map((color) => (
            <div
              key={color}
              style={{ width: 56, height: 14, borderRadius: 7, background: color }}
            />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
