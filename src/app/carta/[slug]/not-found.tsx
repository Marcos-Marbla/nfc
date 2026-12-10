import Link from "next/link";

export default function CartaNoDisponible() {
  return (
    <main className="plain-page">
      <h1>Esta carta no está disponible</h1>
      <p>Puede que el enlace no sea correcto o que el restaurante la haya desactivado temporalmente. Pide la carta al personal.</p>
      <p><Link href="/">Ir a la página principal</Link></p>
    </main>
  );
}
