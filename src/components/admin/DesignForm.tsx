"use client";

import { useState, useTransition } from "react";
import { updateRestaurant } from "@/app/admin/actions";
import { LAYOUT_LABEL, type Layout } from "@/lib/menu";
import { MediaUpload } from "./MediaUpload";

type Initial = {
  name: string; tagline: string; color_primary: string; color_accent: string; color_background: string;
  layout: Layout; logo: { id: string; url: string } | null;
};

export function DesignForm({ restaurantId, initial }: { restaurantId: string; initial: Initial }) {
  const [logo, setLogo] = useState(initial.logo);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; text: string; fe?: Record<string, string> } | null>(null);
  const fe = result?.fe ?? {};
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("logo_media_id", logo?.id ?? "");
        setResult(null);
        start(async () => {
          const r = await updateRestaurant(restaurantId, fd);
          setResult(r.ok ? { ok: true, text: r.message ?? "Guardado." } : { ok: false, text: r.error, fe: r.fieldErrors });
        });
      }}
    >
      <div className="field">
        <label htmlFor="r-name">Nombre del restaurante</label>
        <input id="r-name" name="name" defaultValue={initial.name} required maxLength={120} aria-invalid={!!fe.name} />
        {fe.name && <p className="field__err">{fe.name}</p>}
      </div>
      <div className="field">
        <label htmlFor="r-tag">Frase bajo el nombre (opcional)</label>
        <input id="r-tag" name="tagline" defaultValue={initial.tagline} maxLength={160} />
      </div>
      <MediaUpload restaurantId={restaurantId} kind="image" label="Logotipo" value={logo} onChange={setLogo} testId="logo-upload" />
      <fieldset className="colors">
        <legend>Colores</legend>
        {([
          ["color_primary", "Principal"],
          ["color_accent", "Acento"],
          ["color_background", "Fondo"],
        ] as const).map(([k, l]) => (
          <label key={k} className="color-field">
            <input type="color" name={k} defaultValue={initial[k]} />
            <span>{l}</span>
            {fe[k] && <span className="field__err">{fe[k]}</span>}
          </label>
        ))}
      </fieldset>
      <fieldset className="layout-pick">
        <legend>Formato de la carta</legend>
        {(Object.keys(LAYOUT_LABEL) as Layout[]).map((l) => (
          <label key={l} className="radio-card">
            <input type="radio" name="layout" value={l} defaultChecked={initial.layout === l} />
            <span>
              <strong>{LAYOUT_LABEL[l]}</strong>
              <small>{l === "grid" ? "Dos platos por fila en el móvil." : "Un plato por franja con panel de información giratorio."}</small>
            </span>
          </label>
        ))}
      </fieldset>
      {result && <p className={result.ok ? "form-info" : "form-error"} role={result.ok ? "status" : "alert"}>{result.text}</p>}
      <button className="btn btn--dark" disabled={pending}>{pending ? "Guardando…" : "Guardar diseño"}</button>
    </form>
  );
}
