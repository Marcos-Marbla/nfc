import { requireOwner } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import "@/styles/admin.css";

export const metadata = { title: "Administración general", robots: { index: false } };

export default async function SuperLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireOwner();
  return <AdminShell email={user.email ?? ""} owner>{children}</AdminShell>;
}
