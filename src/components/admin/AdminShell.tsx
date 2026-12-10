import Link from "next/link";
import { logout } from "@/app/acceso/actions";

export function AdminShell({ email, owner, children }: { email: string; owner: boolean; children: React.ReactNode }) {
  return (
    <div className="admin">
      <header className="admin-bar">
        <Link href="/admin" className="admin-bar__brand">gusto <span>panel</span></Link>
        <nav aria-label="Panel" className="admin-bar__nav">
          <Link href="/admin">Mis restaurantes</Link>
          {owner && <Link href="/superadmin">Administración general</Link>}
          <Link href="/admin/cuenta" title={email}>Mi cuenta</Link>
          <form action={logout}>
            <button className="linklike" type="submit">Salir</button>
          </form>
        </nav>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
