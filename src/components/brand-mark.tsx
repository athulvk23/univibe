/** Shared logo mark for generated app icons (ImageResponse-compatible inline styles). */
export function BrandMark({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center",
      background: "linear-gradient(135deg, #9575ff 0%, #7c3aed 55%, #5823ad 100%)", borderRadius: size * 0.22 }}>
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round">
        <path d="M6 5v7a6 6 0 0 0 12 0V5" />
      </svg>
    </div>
  );
}
