"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createRestaurant, inviteAdmin, revokeAdmin, setRestaurantActive, updateRestaurantBasics } from "@/app/superadmin/actions";

type Msg = { ok: boolean; text: string } | null;
const Feedback = ({ msg }: { msg: Msg }) =>
  msg ? <p className={msg.ok ? "form-info" : "form-error"} role={msg.ok ? "status" : "alert"}>{msg.text}</p> : null;

function slugify(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " y ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export function CreateRestaurantForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  return (
    <form
      className="create-form"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await createRestaurant(fd);
          if (r.ok) {
            setMsg({ ok: true, text: r.message ?? "Creado." });
            router.push(`/superadmin/${r.data!.id}`);
          } else setMsg({ ok: false, text: r.error });
        });
      }}
    >
      <div className="field">
        <label htmlFor="nr-name">Nombre</label>
        <input id="nr-name" name="name" required value={name} onChange={(e) => { setName(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }} />
      </div>
      <div className="field">
        <label htmlFor="nr-slug">Slug de la URL</label>
        <input id="nr-slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={(e) => { setTouched(true); setSlug(e.target.value); }} aria-describedby="nr-slug-h" />
        <small id="nr-slug-h" className="muted">/carta/{slug || "…"} · no se podrá cambiar después</small>
      </div>
      <div className="field">
        <label htmlFor="nr-layout">Formato</label>
        <select id="nr-layout" name="layout" defaultValue="grid">
          <option value="grid">Cuadrícula 2×2</option>
          <option value="strips">Franjas de ancho completo</option>
        </select>
      </div>
      <button className="btn btn--primary align-end" disabled={pending}>{pending ? "Creando…" : "Crear restaurante"}</button>
      <Feedback msg={msg} />
    </form>
  );
}

export function ActiveToggle({ rid, active, name }: { rid: string; active: boolean; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  return (
    <span className="toggle-wrap">
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={`Carta de ${name} ${active ? "activa" : "desactivada"}`}
        className={`switch ${active ? "switch--on" : ""}`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await setRestaurantActive(rid, !active);
            setMsg(r.ok ? null : { ok: false, text: r.error });
            router.refresh();
          })
        }
      >
        <span className="switch__knob" aria-hidden="true" />
        <span className="switch__text">{active ? "Activa" : "Desactivada"}</span>
      </button>
      <Feedback msg={msg} />
    </span>
  );
}

export function BasicsForm({ rid, name }: { rid: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  return (
    <form
      className="row-wrap"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await updateRestaurantBasics(rid, fd);
          setMsg(r.ok ? { ok: true, text: r.message ?? "Guardado." } : { ok: false, text: r.error });
          router.refresh();
        });
      }}
    >
      <div className="field grow">
        <label htmlFor="b-name">Nombre</label>
        <input id="b-name" name="name" defaultValue={name} required maxLength={120} />
      </div>
      <button className="btn btn--small btn--dark align-end" disabled={pending}>Guardar</button>
      <Feedback msg={msg} />
    </form>
  );
}

export function InviteForm({ rid }: { rid: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [link, setLink] = useState<string | null>(null);
  return (
    <div className="stack">
      <form
        className="row-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const email = String(new FormData(form).get("email"));
          start(async () => {
            const r = await inviteAdmin(rid, email);
            if (r.ok) {
              setMsg({ ok: true, text: r.message ?? "Hecho." });
              setLink(r.data?.link ?? null);
              form.reset();
              router.refresh();
            } else {
              setMsg({ ok: false, text: r.error });
              setLink(null);
            }
          });
        }}
      >
        <div className="field grow">
          <label htmlFor="inv-email">Email del administrador</label>
          <input id="inv-email" name="email" type="email" required autoComplete="off" />
        </div>
        <button className="btn btn--small btn--primary align-end" disabled={pending}>{pending ? "Asignando…" : "Invitar y asignar"}</button>
      </form>
      <Feedback msg={msg} />
      {link && (
        <div className="field">
          <label htmlFor="inv-link">Enlace de invitación (de un solo uso)</label>
          <input id="inv-link" readOnly value={link} data-testid="invite-link" onFocus={(e) => e.currentTarget.select()} />
        </div>
      )}
    </div>
  );
}

export function RevokeButton({ rid, userId, email }: { rid: string; userId: string; email: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn--small btn--ghost"
      disabled={pending}
      aria-label={`Revocar acceso de ${email}`}
      onClick={() => {
        if (!confirm(`¿Revocar el acceso de ${email}?`)) return;
        start(async () => {
          await revokeAdmin(rid, userId);
          router.refresh();
        });
      }}
    >
      Revocar
    </button>
  );
}
