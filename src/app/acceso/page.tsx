import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";
import "@/styles/admin.css";

export const metadata = { title: "Acceso restaurantes", robots: { index: false } };

export default async function AccesoPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/admin" } = await searchParams;
  const { user } = await getSessionUser();
  if (user) redirect(next.startsWith("/superadmin") ? next : "/admin");
  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link href="/" className="auth-brand">gusto</Link>
        <h1>Acceso restaurantes</h1>
        <p className="muted">Entra con la cuenta que te ha dado tu gestor. Si aún no tienes acceso, pídeselo a Gusto.</p>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
