"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCategory, deleteCategory, renameCategory, reorder } from "@/app/admin/actions";

type Cat = { id: string; name: string; count: number };

export function CategoryManager({ restaurantId, categories }: { restaurantId: string; categories: Cat[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [name, setName] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? (r.message ? { ok: true, text: r.message } : null) : { ok: false, text: r.error ?? "Error" });
      if (r.ok) router.refresh();
    });

  const move = (i: number, dir: -1 | 1) => {
    const ids = categories.map((c) => c.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => reorder(restaurantId, "categories", ids));
  };

  return (
    <div className="stack" aria-busy={pending}>
      {categories.length === 0 && <p className="muted">Crea tu primera categoría, por ejemplo «Entrantes».</p>}
      <ol className="cat-list">
        {categories.map((c, i) => (
          <li key={c.id} className="cat-row" data-testid="category-row">
            <form
              className="cat-row__form"
              onSubmit={(e) => {
                e.preventDefault();
                const v = String(new FormData(e.currentTarget).get("name"));
                run(() => renameCategory(restaurantId, c.id, v));
              }}
            >
              <label className="sr-only" htmlFor={`cat-${c.id}`}>Nombre de la categoría</label>
              <input id={`cat-${c.id}`} name="name" defaultValue={c.name} maxLength={80} />
              <button className="btn btn--small btn--ghost" type="submit">Guardar</button>
            </form>
            <span className="muted small">{c.count} {c.count === 1 ? "plato" : "platos"}</span>
            <div className="row-btns">
              <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0 || pending} aria-label={`Subir ${c.name}`}>↑</button>
              <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === categories.length - 1 || pending} aria-label={`Bajar ${c.name}`}>↓</button>
              <button
                type="button"
                className="icon-btn icon-btn--danger"
                disabled={pending}
                aria-label={`Eliminar ${c.name}`}
                onClick={() => {
                  if (confirm(`¿Eliminar la categoría «${c.name}»?`)) run(() => deleteCategory(restaurantId, c.id));
                }}
              >
                ✕
              </button>
            </div>
          </li>
        ))}
      </ol>
      <form
        className="row-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const r = await createCategory(restaurantId, name);
            if (r.ok) setName("");
            return r;
          });
        }}
      >
        <div className="field grow">
          <label htmlFor="new-cat">Nueva categoría</label>
          <input id="new-cat" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ej.: Postres" />
        </div>
        <button className="btn btn--small btn--dark align-end" disabled={pending || !name.trim()}>Añadir</button>
      </form>
      {msg && <p className={msg.ok ? "form-info" : "form-error"} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
    </div>
  );
}
