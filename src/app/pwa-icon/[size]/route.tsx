import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/brand-mark";

/** PNG app icons for the web app manifest (192, 512 and a padded maskable 512). */
export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const maskable = size === "maskable";
  const px = maskable ? 512 : size === "512" ? 512 : 192;
  return new ImageResponse(
    maskable
      ? <div style={{ width: px, height: px, display: "flex", alignItems: "center", justifyContent: "center", background: "#7c3aed" }}><BrandMark size={px * 0.72} /></div>
      : <BrandMark size={px} />,
    { width: px, height: px, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
