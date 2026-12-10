import { requireUser, isOwner } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import "@/styles/admin.css";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser("/admin");
  const owner = await isOwner(supabase);
  return <AdminShell email={user.email ?? ""} owner={owner}>{children}</AdminShell>;
}

