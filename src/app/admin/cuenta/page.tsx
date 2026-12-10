import { requireUser } from "@/lib/auth";
import { PasswordForm } from "./PasswordForm";

export const metadata = { title: "Mi cuenta" };

export default async function CuentaPage() {
  const { user } = await requireUser("/admin/cuenta");
  return (
    <div className="admin-narrow">
      <h1>Mi cuenta</h1>
      <p className="muted">Sesión iniciada como <strong>{user.email}</strong>.</p>
      <section className="panel">
        <h2>Contraseña</h2>
        <p className="muted">Si acabas de aceptar una invitación, crea aquí tu contraseña.</p>
        <PasswordForm />
      </section>
    </div>
  );
}
