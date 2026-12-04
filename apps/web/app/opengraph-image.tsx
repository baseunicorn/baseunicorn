import { ImageResponse } from "next/og";

/** Share image for WhatsApp, LinkedIn and X: the promise, on emerald. */
export const alt = "BaseUnicorn: keep your tools, we run the work between them";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#00774b", color: "#fff", fontFamily: "monospace" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30 }}>
          <div style={{ width: 26, height: 26, background: "#fff" }} />
          baseunicorn
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 32, opacity: 0.92 }}>Shopify. Shiprocket. Razorpay. Zoho. Meta.</div>
          <div style={{ fontSize: 104, letterSpacing: -5, lineHeight: 1, marginTop: 24 }}>Finally, one business.</div>
        </div>
        <div style={{ fontSize: 28, opacity: 0.92 }}>The work between your tools, done. You just say yes.</div>
      </div>
    ),
    size,
  );
}
