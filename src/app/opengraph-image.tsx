import { ImageResponse } from "next/og";

// The picture LinkedIn and other sites show when the link is shared. It uses fixed text, so
// it is built once and never needs the database.
export const alt =
  "Portfolio and proof of work: every skill linked to the project that proves it";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "80px",
        background: "#0B111A",
        color: "#E4EAF2",
      }}
    >
      <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, display: "flex" }}>
        <span
          style={{
            background: "#FFC84A",
            color: "#1A1305",
            padding: "0 18px",
          }}
        >
          Proof of work
        </span>
      </div>
      <div style={{ fontSize: 64, fontWeight: 700, marginTop: 28, lineHeight: 1.1 }}>
        Every skill linked to the project that proves it.
      </div>
      <div style={{ fontSize: 34, marginTop: 36, color: "#9AA9BC" }}>
        Projects, experience and certificates, matched to the role.
      </div>
    </div>,
    size,
  );
}
