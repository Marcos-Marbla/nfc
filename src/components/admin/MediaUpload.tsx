"use client";

import { useId, useRef, useState } from "react";
import { createUploadUrl, registerMedia } from "@/app/admin/actions";

const RULES = {
  image: { accept: "image/jpeg,image/png,image/webp", max: 8, label: "JPG, PNG o WebP, máx. 8 MB" },
  video: { accept: "video/mp4,video/webm,video/quicktime", max: 100, label: "MP4, WebM o MOV, máx. 100 MB" },
} as const;

type Props = {
  restaurantId: string;
  kind: "image" | "video";
  label: string;
  value: { id: string; url: string } | null;
  onChange: (v: { id: string; url: string } | null) => void;
  testId?: string;
  error?: string;
};

/** Subida directa a Storage con barra de progreso y validación previa. */
export function MediaUpload({ restaurantId, kind, label, value, onChange, testId, error }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const rule = RULES[kind];

  async function handle(file: File) {
    setMsg(null);
    if (!rule.accept.split(",").includes(file.type)) {
      setMsg(`Formato no admitido (${file.type || "desconocido"}). Usa ${rule.label}.`);
      return;
    }
    if (file.size > rule.max * 1024 * 1024) {
      setMsg(`El archivo pesa ${(file.size / 1024 / 1024).toFixed(1)} MB. Máximo ${rule.max} MB.`);
      return;
    }
    setProgress(0);
    const prep = await createUploadUrl(restaurantId, kind, file.type, file.size);
    if (!prep.ok || !prep.data) {
      setProgress(null);
      setMsg(prep.ok ? "Error inesperado." : prep.error);
      return;
    }
    const ok = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", prep.data!.signedUrl);
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.setRequestHeader("x-upsert", "false");
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(file);
    });
    if (!ok) {
      setProgress(null);
      setMsg("La subida ha fallado. Comprueba la conexión e inténtalo de nuevo.");
      return;
    }
    const reg = await registerMedia(restaurantId, prep.data.path, kind, file.type);
    setProgress(null);
    if (!reg.ok || !reg.data) {
      setMsg(reg.ok ? "Error inesperado." : reg.error);
      return;
    }
    onChange(reg.data);
    setMsg("Archivo subido. Guarda los cambios para aplicarlo.");
    if (input.current) input.current.value = "";
  }

  return (
    <div className="upload" data-testid={testId}>
      <span className="upload__label" id={`${id}-l`}>{label}</span>
      <div className="upload__row">
        <div className="upload__preview">
          {value?.url ? (
            kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value.url} alt={`Vista previa: ${label}`} />
            ) : (
              <video src={value.url} muted playsInline controls preload="metadata" aria-label={`Vista previa: ${label}`} />
            )
          ) : (
            <span className="upload__empty">Sin archivo</span>
          )}
        </div>
        <div className="upload__controls">
          <label className="btn btn--small btn--ghost upload__pick" htmlFor={id}>
            {value ? "Reemplazar" : "Subir"} {kind === "image" ? "imagen" : "vídeo"}
          </label>
          <input
            ref={input}
            id={id}
            className="sr-only"
            type="file"
            accept={rule.accept}
            aria-labelledby={`${id}-l`}
            aria-describedby={`${id}-h`}
            disabled={progress !== null}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handle(f);
            }}
          />
          {value && (
            <button type="button" className="linklike" onClick={() => onChange(null)}>
              Quitar
            </button>
          )}
          <span className="upload__hint" id={`${id}-h`}>{rule.label}</span>
        </div>
      </div>
      {progress !== null && (
        <div className="upload__progress">
          <progress max={100} value={progress} aria-label={`Subiendo ${label}`} />
          <span aria-live="polite">{progress}%</span>
        </div>
      )}
      {msg && <p className={msg.startsWith("Archivo subido") ? "form-info" : "form-error"} role={msg.startsWith("Archivo subido") ? "status" : "alert"}>{msg}</p>}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
