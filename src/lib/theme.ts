import { cookies } from "next/headers";
export type Theme = "dark" | "light";
/** Dark (premium black) is the default; the uv_theme cookie remembers a switch to light. */
export async function getTheme(): Promise<Theme> {
  return (await cookies()).get("uv_theme")?.value === "light" ? "light" : "dark";
}
export const THEME_COLOR: Record<Theme, string> = { dark: "#060608", light: "#fafafb" };
