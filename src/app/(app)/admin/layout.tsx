import { requireAdmin } from "@/lib/auth";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // 404 for everyone else; every admin action re-checks server-side too
  return children;
}
