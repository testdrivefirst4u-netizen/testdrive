import { ImageResponse } from "next/og";

// Default social-share image (1200×630) used when a page has no image of its own.
export const alt = "New cars, bikes and EVs in India — prices, comparisons and test drives";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SITE_NAME = "TestDriveFirst"; // fixed brand: the old NEXT_PUBLIC_SITE_NAME env value is stale

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          justifyContent: "space-between", padding: 72, background: "#F3F6FC", color: "#0F172A",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
          {SITE_NAME}
          <span style={{ color: "#1D4ED8" }}>.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
            Find the right car.
          </div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, color: "#1D4ED8" }}>
            Drive it first.
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#334155", marginTop: 8 }}>
            On-road prices · Comparisons · Free test drives at home
          </div>
        </div>
      </div>
    ),
    size,
  );
}
