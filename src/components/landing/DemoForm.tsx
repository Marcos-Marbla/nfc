"use client";

import { startTransition, useActionState } from "react";
import { requestDemo, type DemoState } from "@/app/actions-demo";

export function DemoForm() {
  const [state, action, pending] = useActionState<DemoState, FormData>(requestDemo, null);
  const err = state?.errors ?? {};
  if (state?.ok) {
    return (
      <div className="demo-ok" role="status" data-testid="demo-ok">
        <h3>¡Gracias!</h3>
        <p>{state.message}</p>
      </div>
    );
  }
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="field">
      <label htmlFor={`demo-${name}`}>{label}</label>
      <input id={`demo-${name}`} name={name} aria-invalid={!!err[name]} aria-describedby={err[name] ? `demo-${name}-err` : undefined} {...props} />
      {err[name] && <p className="field__err" id={`demo-${name}-err`}>{err[name]}</p>}
    </div>
  );
  return (
    <form
      className="demo-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <div className="demo-form__grid">
        {field("contact_name", "Tu nombre", { required: true, autoComplete: "name" })}
        {field("restaurant_name", "Restaurante", { required: true, autoComplete: "organization" })}
        {field("email", "Email", { required: true, type: "email", autoComplete: "email" })}
        {field("phone", "Teléfono (opcional)", { type: "tel", autoComplete: "tel" })}
        {field("city", "Ciudad (opcional)", { autoComplete: "address-level2" })}
      </div>
      <div className="field">
        <label htmlFor="demo-message">¿Qué te gustaría ver? (opcional)</label>
        <textarea id="demo-message" name="message" rows={3} maxLength={1000} />
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="demo-website">No rellenes este campo</label>
        <input id="demo-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state && !state.ok && <p className="form-error" role="alert">{state.message}</p>}
      <button className="btn btn--primary" type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Solicitar demo"}
      </button>
      <p className="demo-form__legal">Usaremos tus datos solo para contactarte sobre la demo.</p>
    </form>
  );
}
