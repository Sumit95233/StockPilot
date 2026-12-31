import { ImageResponse } from "next/og";

export const alt = "StockPilot — Operating Intelligence for Growing Indian Businesses";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#020617",
          color: "#F8FAFC",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              height: "56px",
              width: "56px",
              borderRadius: "14px",
              background: "#2563EB",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: 800,
              color: "#FFFFFF",
            }}
          >
            SP
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>StockPilot</span>
            <span style={{ fontSize: "14px", color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.14em" }}>
              Easy Profit OS • India
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div style={{ fontSize: "58px", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            Know your true profit. Recover every rupee you leak.
          </div>
          <div style={{ fontSize: "24px", color: "#CBD5E1", lineHeight: 1.4 }}>
            CM1 / CM2 / CM3 • RTO Impact • Fee Claim Tickets • Excel &amp; CSV • Hinglish Easy Mode
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px", fontSize: "18px", color: "#93C5FD" }}>
          <span>Amazon • Flipkart • Myntra • Shopify • Tally</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
