import { ImageResponse } from "next/og";

export const alt = "HillTally: Congress in plain words, in English and Spanish";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The preview card shown when a HillTally link is shared. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#ffffff", padding: 72, color: "#1d2421" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="76" height="76" viewBox="0 0 34 34" fill="none" stroke="#1e6e50" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
            <path d="M4 30h26M7 30V16M13 30V16M21 30V16M27 30V16M4 14 17 5l13 9z" />
          </svg>
          <div style={{ fontSize: 60, fontWeight: 800, letterSpacing: -2 }}>HillTally</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3, maxWidth: 980 }}>What do you want to know about Congress?</div>
          <div style={{ fontSize: 34, color: "#3f4743" }}>Your lawmakers, bills and votes in plain words. In English and Spanish.</div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {["#e3f2ea", "#ffe8d6", "#fff3c4"].map((c) => (
            <div key={c} style={{ flex: 1, height: 22, borderRadius: 999, background: c }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
