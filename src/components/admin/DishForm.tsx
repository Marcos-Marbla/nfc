"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteDish, saveDish } from "@/app/admin/actions";
import { ALLERGENS, DIETARY_TAGS, NUTRIENTS, STATUS_LABEL, type DishStatus } from "@/lib/menu";
import { MediaUpload } from "./MediaUpload";

type M = { id: string; url: string } | null;
type Initial = {
  id?: string; name: string; description: string; price: string; category_id: string; status: DishStatus;
  media_type: "photo" | "video"; photo: M; video: M; poster: M;
  allergens_declared: boolean; allergens: string[]; dietary_tags: string[];
  nutrition_basis: "per_serving" | "per_100g" | ""; nutrition: Record<string, string>;
};

const EMPTY = (cat: string): Initial => ({
  name: "", description: "", price: "", category_id: cat, status: "draft", media_type: "photo",
  photo: null, video: null, poster: null, allergens_declared: false, allergens: [], dietary_tags: [],
  nutrition_basis: "", nutrition: {},
});

export function DishForm({ restaurantId, categories, initial, notice }: { restaurantId: string; categories: { id: string; name: string }[]; initial?: Initial; notice?: string }) {
  const router = useRouter();
  const [v, setV] = useState<Initial>(initial ?? EMPTY(categories[0]?.id ?? ""));
  const [pending, start] = useTransition();
  const [res, setRes] = useState<{ ok: boolean; text: string; fe?: Record<string, string> } | null>(notice ? { ok: true, text: notice } : null);
  const fe = res?.fe ?? {};
  const set = <K extends keyof Initial>(k: K, val: Initial[K]) => setV((p) => ({ ...p, [k]: val }));
  const toggle = (k: "allergens" | "dietary_tags", code: string) =>
    setV((p) => ({ ...p, [k]: p[k].includes(code) ? p[k].filter((x) => x !== code) : [...p[k], code] }));

  const submit = (status: DishStatus) => {
    setRes(null);
    start(async () => {
      const r = await saveDish(restaurantId, {
        id: v.id, name: v.name, description: v.description, price: v.price, category_id: v.category_id, status,
        media_type: v.media_type, photo_media_id: v.photo?.id ?? null, video_media_id: v.video?.id ?? null, poster_media_id: v.poster?.id ?? null,
        allergens_declared: v.allergens_declared, allergens: v.allergens, dietary_tags: v.dietary_tags,
        nutrition_basis: v.nutrition_basis, nutrition: v.nutrition,
      });
      if (r.ok) {
        setRes({ ok: true, text: r.message ?? "Guardado." });
        setV((p) => ({ ...p, status, id: r.data?.id ?? p.id }));
        if (!v.id && r.data?.id) router.replace(`/admin/${restaurantId}/platos/${r.data.id}?guardado=${status}`);
        else router.refresh();
      } else {
        setRes({ ok: false, text: r.error, fe: r.fieldErrors });
      }
    });
  };

  return (
    <form
      className="dish-form stack-lg"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit(v.status);
      }}
    >
      <section className="panel stack">
        <h2>Datos del plato</h2>
        <div className="field">
          <label htmlFor="d-name">Nombre</label>
          <input id="d-name" value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={120} required aria-invalid={!!fe.name} aria-describedby={fe.name ? "d-name-e" : undefined} />
          {fe.name && <p className="field__err" id="d-name-e">{fe.name}</p>}
        </div>
        <div className="field">
          <label htmlFor="d-desc">Descripción</label>
          <textarea id="d-desc" rows={3} value={v.description} onChange={(e) => set("description", e.target.value)} maxLength={600} />
          {fe.description && <p className="field__err">{fe.description}</p>}
        </div>
        <div className="two-col">
          <div className="field">
            <label htmlFor="d-price">Precio (€)</label>
            <input id="d-price" inputMode="decimal" placeholder="12,50" value={v.price} onChange={(e) => set("price", e.target.value)} required aria-invalid={!!fe.price} aria-describedby={fe.price ? "d-price-e" : undefined} />
            {fe.price && <p className="field__err" id="d-price-e">{fe.price}</p>}
          </div>
          <div className="field">
            <label htmlFor="d-cat">Categoría</label>
            <select id="d-cat" value={v.category_id} onChange={(e) => set("category_id", e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {fe.category_id && <p className="field__err">{fe.category_id}</p>}
          </div>
        </div>
      </section>

      <section className="panel stack">
        <h2>Foto o vídeo</h2>
        <fieldset className="seg">
          <legend className="sr-only">Tipo de medio</legend>
          {(["photo", "video"] as const).map((t) => (
            <label key={t} className="seg__opt">
              <input type="radio" name="media_type" value={t} checked={v.media_type === t} onChange={() => set("media_type", t)} />
              <span>{t === "photo" ? "Foto" : "Vídeo"}</span>
            </label>
          ))}
        </fieldset>
        {v.media_type === "photo" ? (
          <MediaUpload restaurantId={restaurantId} kind="image" label="Foto del plato" value={v.photo} onChange={(m) => set("photo", m)} testId="photo-upload" error={fe.media} />
        ) : (
          <>
            <MediaUpload restaurantId={restaurantId} kind="video" label="Vídeo vertical del plato" value={v.video} onChange={(m) => set("video", m)} testId="video-upload" error={fe.media} />
            <MediaUpload restaurantId={restaurantId} kind="image" label="Imagen de portada del vídeo" value={v.poster} onChange={(m) => set("poster", m)} testId="poster-upload" error={fe.poster} />
          </>
        )}
      </section>

      <section className="panel stack">
        <h2>Alérgenos</h2>
        <fieldset className="stack">
          <legend className="sr-only">Información de alérgenos</legend>
          <label className="check">
            <input type="radio" name="al-decl" checked={!v.allergens_declared} onChange={() => set("allergens_declared", false)} />
            Sin información: la carta mostrará «Consulta al personal del restaurante».
          </label>
          <label className="check">
            <input type="radio" name="al-decl" checked={v.allergens_declared} onChange={() => set("allergens_declared", true)} />
            Declarar los alérgenos de este plato (marca los que contiene; ninguno = sin alérgenos).
          </label>
        </fieldset>
        {v.allergens_declared && (
          <fieldset className="check-grid">
            <legend>Contiene</legend>
            {ALLERGENS.map((a) => (
              <label key={a.code} className="check">
                <input type="checkbox" checked={v.allergens.includes(a.code)} onChange={() => toggle("allergens", a.code)} />
                <span aria-hidden="true">{a.symbol}</span> {a.label}
              </label>
            ))}
          </fieldset>
        )}
      </section>

      <section className="panel stack">
        <h2>Etiquetas dietéticas</h2>
        <fieldset className="check-grid">
          <legend className="sr-only">Etiquetas dietéticas</legend>
          {DIETARY_TAGS.map((t) => (
            <label key={t.code} className="check">
              <input type="checkbox" checked={v.dietary_tags.includes(t.code)} onChange={() => toggle("dietary_tags", t.code)} />
              <span aria-hidden="true">{t.symbol}</span> {t.label}
            </label>
          ))}
        </fieldset>
      </section>

      <section className="panel stack">
        <h2>Información nutricional (opcional)</h2>
        <div className="field">
          <label htmlFor="d-basis">Las cifras son</label>
          <select id="d-basis" value={v.nutrition_basis} onChange={(e) => set("nutrition_basis", e.target.value as Initial["nutrition_basis"])} aria-invalid={!!fe.nutrition_basis}>
            <option value="">— Elige —</option>
            <option value="per_serving">Por ración</option>
            <option value="per_100g">Por 100 g</option>
          </select>
          {fe.nutrition_basis && <p className="field__err">{fe.nutrition_basis}</p>}
        </div>
        <div className="nutri-grid">
          {NUTRIENTS.map((n) => (
            <div key={n.key} className="field">
              <label htmlFor={`n-${n.key}`}>{n.label} ({n.unit})</label>
              <input id={`n-${n.key}`} inputMode="decimal" value={v.nutrition[n.key] ?? ""} onChange={(e) => set("nutrition", { ...v.nutrition, [n.key]: e.target.value })} aria-invalid={!!fe[`nutrition.${n.key}`]} />
              {fe[`nutrition.${n.key}`] && <p className="field__err">{fe[`nutrition.${n.key}`]}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="panel stack sticky-actions">
        <div className="field">
          <label htmlFor="d-status">Estado</label>
          <select id="d-status" value={v.status} onChange={(e) => set("status", e.target.value as DishStatus)}>
            {(Object.keys(STATUS_LABEL) as DishStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <p className="muted small">Solo los platos publicados aparecen en la carta y en los vídeos.</p>
        </div>
        {res && <p className={res.ok ? "form-info" : "form-error"} role={res.ok ? "status" : "alert"} data-testid="dish-form-msg">{res.text}</p>}
        <div className="row-wrap">
          <button type="submit" className="btn btn--primary" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
          {v.status !== "draft" && (
            <button type="button" className="btn btn--ghost" disabled={pending} onClick={() => submit("draft")}>Guardar como borrador</button>
          )}
          {v.id && (
            <button
              type="button"
              className="btn btn--danger"
              disabled={pending}
              onClick={() => {
                if (!confirm(`¿Eliminar «${v.name}»? No se puede deshacer.`)) return;
                start(async () => {
                  const r = await deleteDish(restaurantId, v.id!);
                  if (r.ok) router.push(`/admin/${restaurantId}`);
                  else setRes({ ok: false, text: r.error });
                });
              }}
            >
              Eliminar
            </button>
          )}
        </div>
      </section>
    </form>
  );
}
