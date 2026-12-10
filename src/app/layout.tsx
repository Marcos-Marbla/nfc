import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Gusto · Tu carta, en vídeo", template: "%s · Gusto" },
  description: "Cartas digitales en vídeo para restaurantes: el comensal escanea el QR y ve cada plato antes de pedirlo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1b1712",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <a className="skip-link" href="#contenido">Saltar al contenido</a>
        <div id="contenido">{children}</div>
      </body>
    </html>
  );
}
