import { ImageResponse } from "next/og";
import { BRAND_LIME } from "@/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#050505",
          borderRadius: 36,
        }}
      >
        <svg width="120" height="120" viewBox="0 0 48 48" fill="none">
          <path
            d="M3 24h9l3.2-9.5 3.6 19 3.1-12.2L25 24h4.5L22.2 6.5 39 27.2h-6.2L36.5 41 24.8 25.8H3z"
            fill={BRAND_LIME}
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}