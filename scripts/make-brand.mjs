// Builds every logo/icon file from brand/logo-source.png (logo on black). Run: node scripts/make-brand.mjs
// - public/brand/logo.png: logo on a transparent background (for the header and pages)
// - src/app/icon.png (browser tab), src/app/apple-icon.png (iPhone home screen)
// - public/icons/icon-192.png, icon-512.png, icon-maskable-512.png (Android / installed app)
import sharp from "sharp";

const SRC = "brand/logo-source.png";
const CROP = { left: 91, top: 82, width: 359, height: 407 }; // logo area, above the strip at the bottom of the screenshot
const BG = { r: 6, g: 6, b: 8, alpha: 1 }; // app's premium black (#060608)

const { data, info } = await sharp(SRC).extract(CROP).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// The source sits on pure black: brightness gives coverage; un-premultiply to restore true edge colours.
for (let i = 0; i < data.length; i += 4) {
  const m = Math.max(data[i], data[i + 1], data[i + 2]);
  const a = Math.min(1, Math.max(0, (m - 60) / 100)); // steep ramp drops the dark anti-aliasing halo
  if (a === 0) { data[i] = data[i + 1] = data[i + 2] = 0; data[i + 3] = 0; continue; }
  for (let k = 0; k < 3; k++) data[i + k] = Math.min(255, Math.round(data[i + k] / a));
  data[i + 3] = Math.round(a * 255);
}
const logo = await sharp(data, { raw: info }).png().toBuffer();
await sharp(logo).toFile("public/brand/logo.png");

/** Logo centred on a square canvas; `fill` = share of the canvas the logo's height takes. */
async function square(size, fill, background, out) {
  const h = Math.round(size * fill);
  const inner = await sharp(logo).resize({ height: h, fit: "inside" }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: inner, gravity: "center" }]).png().toFile(out);
}
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
await square(64, 0.94, clear, "src/app/icon.png");
await square(180, 0.72, BG, "src/app/apple-icon.png");
await square(192, 0.72, BG, "public/icons/icon-192.png");
await square(512, 0.72, BG, "public/icons/icon-512.png");
await square(512, 0.56, BG, "public/icons/icon-maskable-512.png"); // inside Android's safe zone
console.log("Brand images written.");
