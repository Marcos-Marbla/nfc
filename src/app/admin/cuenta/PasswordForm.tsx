"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function PasswordForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const p1 = String(fd.get("p1"));
        const p2 = String(fd.get("p2"));
        if (p1.length < 8) return setMsg({ ok: false, text: "La contraseña debe tener al menos 8 caracteres." });
        if (p1 !== p2) return setMsg({ ok: false, text: "Las contraseñas no coinciden." });
        setBusy(true);
        const { error } = await createClient().auth.updateUser({ password: p1 });
        setBusy(false);
        setMsg(error ? { ok: false, text: `No se pudo guardar: ${error.message}` } : { ok: true, text: "Contraseña guardada." });
      }}
    >
      <div className="field">
        <label htmlFor="p1">Nueva contraseña</label>
        <input id="p1" name="p1" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      <div className="field">
        <label htmlFor="p2">Repite la contraseña</label>
        <input id="p2" name="p2" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      {msg && <p className={msg.ok ? "form-info" : "form-error"} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <button className="btn btn--dark" disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña"}</button>
    </form>
  );
}
