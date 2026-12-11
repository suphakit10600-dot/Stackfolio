import { ImageResponse } from "next/og";

interface OgCardOptions {
  /** Small line at the top, rendered like a terminal path. */
  label: string;
  title: string;
  subtitle?: string;
  /** Up to six short chips along the bottom. */
  tags?: string[];
  /** Domain shown bottom right. */
  host: string;
  width: number;
  height: number;
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/**
 * Shared 1200x630 share card. Uses only the built-in font, so callers must
 * pass English text: Thai glyphs would render as empty boxes.
 */
export function renderOgCard({
  label,
  title,
  subtitle,
  tags = [],
  host,
  width,
  height,
}: OgCardOptions) {
  const shownTitle = clip(title, 90);
  const titleSize = shownTitle.length > 48 ? 56 : shownTitle.length > 28 ? 68 : 80;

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
          color: "#e6edf3",
          backgroundColor: "#0d1117",
          backgroundImage:
            "radial-gradient(circle at 88% 8%, rgba(88,166,255,0.30), rgba(13,17,23,0) 48%), radial-gradient(circle at 6% 100%, rgba(163,113,247,0.24), rgba(13,17,23,0) 46%)",
        }}
      >
        <div style={{ display: "flex", fontSize: 32, color: "#8b949e" }}>
          <span style={{ color: "#58a6ff" }}>~/</span>
          <span>{clip(label, 40)}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              fontSize: titleSize,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: -1,
            }}
          >
            {shownTitle}
          </div>
          {subtitle ? (
            <div
              style={{
                display: "flex",
                fontSize: 32,
                lineHeight: 1.35,
                color: "#8b949e",
              }}
            >
              {clip(subtitle, 150)}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {tags.slice(0, 6).map((tag) => (
              <div
                key={tag}
                style={{
                  display: "flex",
                  padding: "8px 18px",
                  fontSize: 24,
                  color: "#79c0ff",
                  backgroundColor: "rgba(88,166,255,0.12)",
                  border: "1px solid rgba(88,166,255,0.35)",
                  borderRadius: 999,
                }}
              >
                {clip(tag, 20)}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#8b949e" }}>{host}</div>
        </div>
      </div>
    ),
    { width, height },
  );
}
