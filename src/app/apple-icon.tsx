import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: 180, height: 180, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #9575ff 0%, #7c3aed 55%, #5823ad 100%)" }}>
      <svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round"><path d="M6 5v7a6 6 0 0 0 12 0V5" /></svg>
    </div>, size);
}
