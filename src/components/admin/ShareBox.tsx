"use client";

import { useState } from "react";

export function ShareBox({ url, slug }: { url: string; slug: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <div className="share">
      <label className="field">
        <span>URL pública (no cambia nunca)</span>
        <input readOnly value={url} data-testid="public-url" onFocus={(e) => e.currentTarget.select()} />
      </label>
      <div className="row-wrap">
        <button
          type="button"
          className="btn btn--small btn--dark"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied("Enlace copiado.");
            } catch {
              setCopied("No se pudo copiar automáticamente. Selecciona el enlace y cópialo.");
            }
          }}
        >
          Copiar enlace
        </button>
        <a className="btn btn--small btn--ghost" href={url} target="_blank" rel="noreferrer">Previsualizar carta</a>
      </div>
      {copied && <p className="form-info" role="status">{copied}</p>}
      <div className="share__qr">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/qr/${slug}`} alt={`Código QR que abre ${url}`} width={160} height={160} data-testid="qr-img" />
        <div className="stack">
          <a className="btn btn--small btn--ghost" href={`/api/qr/${slug}`} download={`qr-carta-${slug}.png`} data-testid="qr-download">Descargar QR (PNG)</a>
          <a className="btn btn--small btn--ghost" href={`/api/qr/${slug}?format=svg`} download={`qr-carta-${slug}.svg`}>Descargar QR (SVG)</a>
          <p className="muted small">El QR apunta a la URL pública. Puedes cambiar platos, precios y diseño sin reimprimirlo.</p>
        </div>
      </div>
    </div>
  );
}
