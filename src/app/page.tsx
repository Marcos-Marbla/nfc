import Link from "next/link";
import { DemoForm } from "@/components/landing/DemoForm";
import "@/styles/landing.css";

const EXAMPLE = process.env.NEXT_PUBLIC_EXAMPLE_SLUG || "brasa-y-sal";

export default function Home() {
  return (
    <div className="lp">
      <header className="lp-nav">
        <Link href="/" className="lp-brand" aria-label="Gusto, inicio">
          <span className="lp-brand__dot" aria-hidden="true" /> gusto
        </Link>
        <nav aria-label="Principal" className="lp-nav__links">
          <a href="#formatos">Formatos</a>
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#demo" className="btn btn--dark btn--small">Solicitar demo</a>
        </nav>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero__copy">
            <p className="lp-kicker">Cartas digitales para restaurantes</p>
            <h1>Tu carta, <em>en vídeo</em>.</h1>
            <p className="lp-lead">
              Tus clientes escanean el QR de la mesa, ven tu carta con la imagen de tu marca y abren
              el vídeo de cada plato antes de pedirlo. Sin apps y sin registrarse.
            </p>
            <div className="lp-cta">
              <Link className="btn btn--primary" href={`/carta/${EXAMPLE}`}>Ver carta de ejemplo</Link>
              <a className="btn btn--ghost" href="#demo">Solicitar demo</a>
            </div>
            <ul className="lp-bullets">
              <li>Actualizas precios y platos al momento</li>
              <li>El QR no cambia nunca</li>
              <li>Alérgenos claros en cada plato</li>
            </ul>
          </div>
          <div className="lp-phone" aria-hidden="true">
            <div className="lp-phone__screen">
              <video src="/landing/reel.mp4" poster="/landing/reel.jpg" autoPlay muted loop playsInline />
              <div className="lp-phone__info">
                <span className="lp-phone__cat">Arroces</span>
                <strong>Arroz de la casa</strong>
                <span>18,50 €</span>
              </div>
            </div>
          </div>
        </section>

        <section id="formatos" className="lp-section">
          <h2>Dos formatos. Tú eliges.</h2>
          <p className="lp-sub">Cada restaurante elige el formato de toda su carta y puede cambiarlo cuando quiera desde su panel.</p>
          <div className="lp-formats">
            <article className="lp-format">
              <div className="lp-format__demo lp-format__demo--grid" aria-hidden="true">
                {["paella", "croquetas", "chuleton", "tarta"].map((k) => (
                  <div key={k} className="mini-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/landing/${k}.jpg`} alt="" loading="lazy" />
                    <span />
                  </div>
                ))}
              </div>
              <h3>Cuadrícula 2×2</h3>
              <p>Dos platos por fila en el móvil. Ideal para cartas amplias: se recorre rápido y cada foto o vídeo se abre con un toque.</p>
            </article>
            <article className="lp-format">
              <div className="lp-format__demo lp-format__demo--strips" aria-hidden="true">
                {["lubina", "ensalada", "paella"].map((k) => (
                  <div key={k} className="mini-strip">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/landing/${k}.jpg`} alt="" loading="lazy" />
                    <span><i /><i /><i /></span>
                  </div>
                ))}
              </div>
              <h3>Franjas de ancho completo</h3>
              <p>Un plato por franja: imagen a la izquierda y descripción a la derecha. Al tocar el texto, el panel gira y muestra alérgenos y nutrición.</p>
            </article>
          </div>
        </section>

        <section id="como-funciona" className="lp-section lp-steps">
          <h2>Del QR al plato, en tres toques</h2>
          <ol>
            <li><span className="lp-step__n">1</span><h3>Escanea</h3><p>El cliente escanea el QR de la mesa. La carta se abre en el navegador, sin descargas.</p></li>
            <li><span className="lp-step__n">2</span><h3>Explora</h3><p>Navega por categorías con tu logo y tus colores. Cada plato tiene precio, descripción y alérgenos.</p></li>
            <li><span className="lp-step__n">3</span><h3>Mira el plato</h3><p>Un toque en el vídeo abre un visor vertical a pantalla completa. Se desliza al siguiente plato, como en las redes.</p></li>
          </ol>
        </section>

        <section id="demo" className="lp-section lp-demo">
          <div>
            <h2>Solicita una demo</h2>
            <p className="lp-sub">Te enseñamos la carta con platos de tu restaurante y te explicamos cómo grabar los vídeos.</p>
          </div>
          <DemoForm />
        </section>
      </main>

      <footer className="lp-footer">
        <p>© {new Date().getFullYear()} Gusto · Cartas digitales en vídeo</p>
        <Link href="/acceso" className="lp-footer__login">Acceso restaurantes</Link>
      </footer>
    </div>
  );
}
