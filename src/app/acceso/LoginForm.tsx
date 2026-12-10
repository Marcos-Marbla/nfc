"use client";

import { useActionState, useState } from "react";
import { login, sendReset, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, null);
  const [resetState, resetAction, resetPending] = useActionState<LoginState, FormData>(sendReset, null);
  const [forgot, setForgot] = useState(false);
  if (forgot) {
    return (
      <form action={resetAction} className="auth-form">
        <div className="field">
          <label htmlFor="reset-email">Email</label>
          <input id="reset-email" name="email" type="email" autoComplete="email" required />
        </div>
        {resetState?.error && <p className="form-error" role="alert">{resetState.error}</p>}
        {resetState?.info && <p className="form-info" role="status">{resetState.info}</p>}
        <button className="btn btn--dark" disabled={resetPending}>{resetPending ? "Enviando…" : "Enviar enlace"}</button>
        <button type="button" className="linklike" onClick={() => setForgot(false)}>Volver al acceso</button>
      </form>
    );
  }
  return (
    <form action={action} className="auth-form">
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="btn btn--dark" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
      <button type="button" className="linklike" onClick={() => setForgot(true)}>¿Has olvidado la contraseña?</button>
    </form>
  );
}
