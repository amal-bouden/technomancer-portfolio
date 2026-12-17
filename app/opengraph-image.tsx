import { ImageResponse } from "next/og";
import { profile, site } from "@/data/portfolio";

/* The preview card shown when the portfolio link is shared (LinkedIn, Slack, Discord...). */
export const alt = `${profile.name}, ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** A tiny pixel lily drawn with blocks, in the site palette. */
const LILY = [
  "....a....",
  "...aaa...",
  ".a.aaa.a.",
  "aaaaaaaaa",
  ".aaaaaaa.",
  "...ggg...",
  "....g....",
  "...gg....",
  "....g....",
];

export default function OpengraphImage() {
  const cell = 14;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0E1113", padding: 48 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", border: "6px solid #262E33", background: "#161B1E" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#9D7CD8", padding: "14px 24px", color: "#0E1113", fontSize: 26, letterSpacing: 4 }}>
            <span>ABOUT_ME.TXT</span>
            <span style={{ display: "flex", gap: 10 }}>
              {[0, 1, 2].map((i) => (
                <span key={i} style={{ width: 18, height: 18, background: "#0E1113" }} />
              ))}
            </span>
          </div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 64px", gap: 64 }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <span style={{ color: "#6B9E78", fontSize: 28, letterSpacing: 6 }}>{site.tagline.toUpperCase()}</span>
              <span style={{ color: "#EDEAE4", fontSize: 92, fontWeight: 800, letterSpacing: 6, marginTop: 18, textShadow: "6px 6px 0 #9D7CD8" }}>
                {profile.name.toUpperCase()}
              </span>
              <span style={{ color: "#9BA3A9", fontSize: 34, marginTop: 24 }}>{profile.role}</span>
              <span style={{ color: "#EDEAE4", fontSize: 30, marginTop: 14 }}>{profile.headline}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {LILY.map((row, y) => (
                <div key={y} style={{ display: "flex" }}>
                  {row.split("").map((c, x) => (
                    <div key={x} style={{ width: cell, height: cell, background: c === "a" ? "#9D7CD8" : c === "g" ? "#6B9E78" : "transparent" }} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", height: 16, background: "#262E33" }}>
            <div style={{ width: "62%", background: "#E0AF68" }} />
          </div>
        </div>
      </div>
    ),
    size,
  );
}
