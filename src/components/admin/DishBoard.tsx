"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reorder, setDishStatus } from "@/app/admin/actions";
import { formatPrice, STATUS_LABEL, type DishStatus } from "@/lib/menu";

type D = { id: string; category_id: string; name: string; price_cents: number; status: DishStatus; thumb: string | null; isVideo: boolean };

export function DishBoard({ restaurantId, currency, categories, dishes }: { restaurantId: string; currency: string; categories: { id: string; name: string }[]; dishes: D[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okText?: string) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? (okText ? { ok: true, text: okText } : null) : { ok: false, text: r.error ?? "Error" });
      if (r.ok) router.refresh();
    });

  if (!categories.length) return <p className="muted">Primero crea una categoría.</p>;
  return (
    <div className="stack" aria-busy={pending}>
      {msg && <p className={msg.ok ? "form-info" : "form-error"} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      {categories.map((c) => {
        const list = dishes.filter((d) => d.category_id === c.id);
        return (
          <div key={c.id} className="dish-group">
            <h3>{c.name}</h3>
            {list.length === 0 ? (
              <p className="muted small">Sin platos.</p>
            ) : (
              <ol className="dish-list">
                {list.map((d, i) => (
                  <li key={d.id} className="dish-row" data-testid="dish-row" data-dish-name={d.name}>
                    <div className="dish-row__thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {d.thumb ? <img src={d.thumb} alt="" /> : <span aria-hidden="true">—</span>}
                      {d.isVideo && <span className="dish-row__vid" aria-label="Con vídeo">▶</span>}
                    </div>
                    <div className="dish-row__main">
                      <Link href={`/admin/${restaurantId}/platos/${d.id}`} className="dish-row__name">{d.name}</Link>
                      <span className="muted small">{formatPrice(d.price_cents, currency)}</span>
                    </div>
                    <span className={`badge badge--${d.status}`}>{STATUS_LABEL[d.status]}</span>
                    <div className="row-btns">
                      {d.status !== "published" ? (
                        <button type="button" className="btn btn--small btn--dark" disabled={pending} onClick={() => run(() => setDishStatus(restaurantId, d.id, "published"), `«${d.name}» publicado.`)}>
                          Publicar
                        </button>
                      ) : (
                        <button type="button" className="btn btn--small btn--ghost" disabled={pending} onClick={() => run(() => setDishStatus(restaurantId, d.id, "hidden"), `«${d.name}» ocultado.`)}>
                          Ocultar
                        </button>
                      )}
                      <button type="button" className="icon-btn" aria-label={`Subir ${d.name}`} disabled={i === 0 || pending}
                        onClick={() => { const ids = list.map((x) => x.id); [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; run(() => reorder(restaurantId, "dishes", ids)); }}>↑</button>
                      <button type="button" className="icon-btn" aria-label={`Bajar ${d.name}`} disabled={i === list.length - 1 || pending}
                        onClick={() => { const ids = list.map((x) => x.id); [ids[i + 1], ids[i]] = [ids[i], ids[i + 1]]; run(() => reorder(restaurantId, "dishes", ids)); }}>↓</button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        );
      })}
    </div>
  );
}
