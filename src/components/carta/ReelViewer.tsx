"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatPrice, type PublicDish } from "@/lib/menu";
import { ChevronIcon, CloseIcon, PlayIcon, SoundIcon } from "./Icons";

type Props = {
  reels: PublicDish[];
  startIndex: number;
  categoryName: Map<string, string>;
  currency: string;
  onClose: () => void;
};

type LoadState = "loading" | "ready" | "error";

export function ReelViewer({ reels, startIndex, categoryName, currency, onClose }: Props) {
  const [active, setActive] = useState(startIndex);
  const [muted, setMuted] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [paused, setPaused] = useState(false);
  const [load, setLoad] = useState<Record<string, LoadState>>({});
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videos = useRef(new Map<number, HTMLVideoElement>());
  const activeRef = useRef(startIndex);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Bloquear el scroll de la carta mientras el visor está abierto
  useLayoutEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const sc = scrollerRef.current;
    if (sc) sc.scrollTop = startIndex * sc.clientHeight;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = prev;
    };
  }, [startIndex]);

  // Índice activo según el desplazamiento (cada vídeo ocupa una pantalla)
  const onScroll = () => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const idx = Math.round(sc.scrollTop / sc.clientHeight);
    const clamped = Math.max(0, Math.min(reels.length - 1, idx));
    if (clamped !== activeRef.current) {
      activeRef.current = clamped;
      setActive(clamped);
      setBlocked(false);
      setPaused(false);
    }
  };

  // Reproducir solo el vídeo activo; pausar el resto
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (i !== active) {
        v.pause();
      }
    });
    const v = videos.current.get(active);
    if (!v) return;
    v.muted = muted;
    if (paused) {
      v.pause();
      return;
    }
    const p = v.play();
    if (p) p.then(() => setBlocked(false)).catch(() => setBlocked(true));
  }, [active, muted, paused]);

  const close = useCallback(() => {
    videos.current.forEach((v) => v.pause());
    onClose();
  }, [onClose]);

  const goTo = useCallback(
    (i: number) => {
      const sc = scrollerRef.current;
      if (!sc || i < 0 || i >= reels.length) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      sc.scrollTo({ top: i * sc.clientHeight, behavior: reduce ? "auto" : "smooth" });
    },
    [reels.length],
  );

  // Teclado: flechas, Escape y foco atrapado dentro del visor
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        goTo(activeRef.current + 1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        goTo(activeRef.current - 1);
      } else if (e.key === "Tab") {
        const nodes = dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])");
        if (!nodes?.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, goTo]);

  const setLoadState = (id: string, s: LoadState) => setLoad((prev) => (prev[id] === s ? prev : { ...prev, [id]: s }));

  const current = reels[active];

  const ui = (
    <div
      ref={dialogRef}
      className="reels"
      role="dialog"
      aria-modal="true"
      aria-label="Vídeos de los platos"
      data-testid="reel-viewer"
    >
      <div ref={scrollerRef} className="reels__scroller" onScroll={onScroll}>
        {reels.map((d, i) => {
          // Precarga limitada: solo el vídeo activo y el siguiente tienen src.
          const withSrc = i === active || i === active + 1;
          const state = load[d.id] ?? "loading";
          return (
            <section
              key={d.id}
              className="reel"
              data-active={i === active ? "true" : "false"}
              data-dish-id={d.id}
              aria-hidden={i !== active}
              aria-roledescription="vídeo"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {d.poster_url && <img className="reel__poster" src={d.poster_url} alt="" />}
              {withSrc && (
                <video
                  ref={(el) => {
                    if (el) videos.current.set(i, el);
                    else videos.current.delete(i);
                  }}
                  className="reel__video"
                  src={d.video_url!}
                  poster={d.poster_url ?? undefined}
                  muted={muted}
                  playsInline
                  loop
                  preload={i === active ? "auto" : "metadata"}
                  onWaiting={() => setLoadState(d.id, "loading")}
                  onCanPlay={() => setLoadState(d.id, "ready")}
                  onPlaying={() => setLoadState(d.id, "ready")}
                  onError={() => setLoadState(d.id, "error")}
                  onClick={() => i === active && setPaused((p) => !p)}
                />
              )}
              {i === active && state === "loading" && !blocked && (
                <p className="reel__status" role="status">Cargando vídeo…</p>
              )}
              {i === active && state === "error" && (
                <p className="reel__status reel__status--error" role="alert">
                  No se pudo cargar el vídeo. Puedes seguir viendo los demás platos.
                </p>
              )}
              <div className="reel__info" data-testid="reel-info">
                <p className="reel__cat" data-testid="reel-category">{categoryName.get(d.category_id)}</p>
                <h2 className="reel__name" data-testid="reel-name">{d.name}</h2>
                <p className="reel__price">{formatPrice(d.price_cents, currency)}</p>
              </div>
            </section>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {current ? `${current.name}, ${categoryName.get(current.category_id)}, ${formatPrice(current.price_cents, currency)}. Vídeo ${active + 1} de ${reels.length}.` : ""}
      </p>

      <div className="reels__top">
        <span className="reels__count" aria-hidden="true">
          {active + 1} / {reels.length}
        </span>
        <button ref={closeRef} type="button" className="reels__btn" onClick={close} aria-label="Cerrar vídeos">
          <CloseIcon />
        </button>
      </div>

      <div className="reels__side">
        <button type="button" className="reels__btn" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Activar sonido" : "Silenciar"} aria-pressed={!muted}>
          <SoundIcon muted={muted} />
        </button>
        <button type="button" className="reels__btn" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Vídeo anterior">
          <ChevronIcon dir="up" />
        </button>
        <button type="button" className="reels__btn" onClick={() => goTo(active + 1)} disabled={active === reels.length - 1} aria-label="Vídeo siguiente">
          <ChevronIcon dir="down" />
        </button>
      </div>

      {(blocked || paused) && (
        <button
          type="button"
          className="reels__playbtn"
          onClick={() => {
            setPaused(false);
            const v = videos.current.get(active);
            v?.play().then(() => setBlocked(false)).catch(() => setBlocked(true));
          }}
          aria-label="Reproducir vídeo"
        >
          <PlayIcon size={36} />
        </button>
      )}
    </div>
  );

  return createPortal(ui, document.body);
}
