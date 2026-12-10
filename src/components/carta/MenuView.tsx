"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatPrice, type PublicDish, type PublicMenu } from "@/lib/menu";
import { DishFacts } from "./DishFacts";
import { ReelViewer } from "./ReelViewer";
import { ChevronIcon, CloseIcon, InfoIcon, PlayIcon, ZoomIcon } from "./Icons";

type DialogState = { dish: PublicDish; mode: "info" | "photo" } | null;

export function MenuView({ menu }: { menu: PublicMenu }) {
  const { restaurant, categories } = menu;
  const dishes = menu.dishes;
  const byCategory = useMemo(() => {
    const m = new Map<string, PublicDish[]>();
    for (const c of categories) m.set(c.id, []);
    for (const d of dishes) m.get(d.category_id)?.push(d);
    return m;
  }, [categories, dishes]);
  const visibleCategories = categories.filter((c) => (byCategory.get(c.id)?.length ?? 0) > 0);
  const categoryName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const reels = useMemo(() => dishes.filter((d) => d.video_url && d.poster_url), [dishes]);

  const [activeCat, setActiveCat] = useState(visibleCategories[0]?.id ?? "");
  const [reelIndex, setReelIndex] = useState<number | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const originRef = useRef<{ id: string; scrollY: number } | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const spyLock = useRef(0);

  // --- Navegación por categorías: resaltar la sección visible ---
  useEffect(() => {
    const sections = visibleCategories
      .map((c) => document.getElementById(`cat-${c.id}`))
      .filter((x): x is HTMLElement => !!x);
    if (!sections.length) return;
    const onScroll = () => {
      if (spyLocked(spyLock)) return;
      const navH = navRef.current?.getBoundingClientRect().height ?? 0;
      const line = navH + 24;
      let current = sections[0].dataset.cat!;
      for (const s of sections) {
        if (s.getBoundingClientRect().top - line <= 0) current = s.dataset.cat!;
      }
      // al final de la página, la última sección
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1].dataset.cat!;
      }
      setActiveCat((prev) => (prev === current ? prev : current));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [visibleCategories]);

  // Mantener la pestaña activa visible dentro de la barra
  useEffect(() => {
    const el = navRef.current?.querySelector<HTMLElement>(`[data-nav-cat="${activeCat}"]`);
    const bar = el?.parentElement?.parentElement;
    if (el && bar) {
      const left = el.offsetLeft - bar.clientWidth / 2 + el.clientWidth / 2;
      bar.scrollTo({ left, behavior: "smooth" });
    }
  }, [activeCat]);

  const goToCategory = (id: string) => {
    const target = document.getElementById(`cat-${id}`);
    if (!target) return;
    setActiveCat(id);
    lockSpy(spyLock, 900);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    // mover el foco al encabezado de la sección para lectores de pantalla
    const heading = target.querySelector<HTMLElement>("h2");
    heading?.focus({ preventScroll: true });
  };

  // --- Visor de reels ---
  const openReel = (dish: PublicDish) => {
    const idx = reels.findIndex((r) => r.id === dish.id);
    if (idx < 0) return;
    originRef.current = { id: dish.id, scrollY: window.scrollY };
    setReelIndex(idx);
  };
  const closeReel = useCallback(() => {
    const origin = originRef.current;
    setReelIndex(null);
    requestAnimationFrame(() => {
      if (!origin) return;
      window.scrollTo({ top: origin.scrollY, behavior: "auto" });
      document.querySelector<HTMLElement>(`[data-reel-origin="${origin.id}"]`)?.focus({ preventScroll: true });
    });
  }, []);

  const openMedia = (dish: PublicDish) => {
    if (dish.video_url) openReel(dish);
    else setDialog({ dish, mode: "photo" });
  };

  const style = {
    "--brand": restaurant.color_primary,
    "--accent": restaurant.color_accent,
    "--paper": restaurant.color_background,
    "--on-brand": readableOn(restaurant.color_primary),
    "--on-accent": readableOn(restaurant.color_accent),
    "--ink": readableOn(restaurant.color_background) === "#ffffff" ? "#f5f1ea" : "#1d1a16",
  } as React.CSSProperties;

  return (
    <div className="carta" style={style} data-layout={restaurant.layout}>
      <header className="carta__header">
        {restaurant.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="carta__logo" src={restaurant.logo_url} alt={`Logotipo de ${restaurant.name}`} width={64} height={64} />
        ) : (
          <span className="carta__logo carta__logo--text" aria-hidden="true">{restaurant.name.slice(0, 1)}</span>
        )}
        <div>
          <h1 className="carta__name">{restaurant.name}</h1>
          {restaurant.tagline && <p className="carta__tagline">{restaurant.tagline}</p>}
        </div>
      </header>

      {visibleCategories.length > 0 && (
        <nav ref={navRef} className="catnav" aria-label="Categorías de la carta">
          <div className="catnav__scroller">
            <ul className="catnav__list">
              {visibleCategories.map((c) => (
                <li key={c.id}>
                  <a
                    href={`#cat-${c.id}`}
                    data-nav-cat={c.id}
                    className="catnav__item"
                    aria-current={activeCat === c.id ? "true" : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      goToCategory(c.id);
                    }}
                  >
                    {c.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}

      <main className="carta__main" id="carta">
        {visibleCategories.length === 0 && (
          <p className="carta__empty">Esta carta todavía no tiene platos publicados.</p>
        )}
        {visibleCategories.map((c) => (
          <section key={c.id} id={`cat-${c.id}`} data-cat={c.id} className="section" aria-labelledby={`h-${c.id}`}>
            <h2 id={`h-${c.id}`} className="section__title" tabIndex={-1}>
              {c.name}
            </h2>
            {restaurant.layout === "grid" ? (
              <ul className="grid" role="list">
                {byCategory.get(c.id)!.map((d) => (
                  <li key={d.id}>
                    <GridCard dish={d} currency={restaurant.currency} onMedia={() => openMedia(d)} onInfo={() => setDialog({ dish: d, mode: "info" })} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="strips" role="list">
                {byCategory.get(c.id)!.map((d) => (
                  <li key={d.id}>
                    <Strip dish={d} currency={restaurant.currency} onMedia={() => openMedia(d)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </main>

      <footer className="carta__footer">
        <p>Precios con impuestos incluidos. Si tienes alguna alergia o intolerancia, consulta al personal.</p>
      </footer>

      {dialog && (
        <DishDialog
          state={dialog}
          categoryName={categoryName.get(dialog.dish.category_id) ?? ""}
          currency={restaurant.currency}
          onClose={() => setDialog(null)}
          onPlay={() => {
            const d = dialog.dish;
            setDialog(null);
            openReel(d);
          }}
        />
      )}

      {reelIndex !== null && (
        <ReelViewer
          reels={reels}
          startIndex={reelIndex}
          categoryName={categoryName}
          currency={restaurant.currency}
          onClose={closeReel}
        />
      )}
    </div>
  );
}

function MediaThumb({ dish, sizes }: { dish: PublicDish; sizes: string }) {
  const src = dish.video_url ? dish.poster_url : dish.photo_url;
  return (
    <>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async" sizes={sizes} className="thumb__img" />
      )}
      {dish.video_url ? (
        <span className="thumb__play" aria-hidden="true">
          <PlayIcon />
        </span>
      ) : (
        <span className="thumb__zoom" aria-hidden="true">
          <ZoomIcon />
        </span>
      )}
    </>
  );
}

function GridCard({ dish, currency, onMedia, onInfo }: { dish: PublicDish; currency: string; onMedia: () => void; onInfo: () => void }) {
  return (
    <article className="card" data-testid="dish-card" data-dish-id={dish.id}>
      <button
        type="button"
        className="card__media thumb"
        onClick={onMedia}
        data-reel-origin={dish.id}
        aria-label={dish.video_url ? `Reproducir vídeo de ${dish.name}` : `Ampliar foto de ${dish.name}`}
      >
        <MediaThumb dish={dish} sizes="(min-width: 900px) 25vw, 50vw" />
      </button>
      <div className="card__body">
        <h3 className="card__name">{dish.name}</h3>
        {dish.description && <p className="card__desc">{dish.description}</p>}
        <div className="card__foot">
          <span className="price">{formatPrice(dish.price_cents, currency)}</span>
          <button type="button" className="card__info" onClick={onInfo} aria-label={`Ver información de ${dish.name}`}>
            <InfoIcon /> <span>Info</span>
          </button>
        </div>
      </div>
    </article>
  );
}

function Strip({ dish, currency, onMedia }: { dish: PublicDish; currency: string; onMedia: () => void }) {
  const [flipped, setFlipped] = useState(false);
  const frontRef = useRef<HTMLButtonElement>(null);
  const backBtnRef = useRef<HTMLButtonElement>(null);
  const backId = `info-${dish.id}`;
  useEffect(() => {
    if (flipped) backBtnRef.current?.focus({ preventScroll: true });
  }, [flipped]);
  return (
    <article className="strip" data-testid="dish-strip" data-dish-id={dish.id}>
      <button
        type="button"
        className="strip__media thumb"
        onClick={onMedia}
        data-reel-origin={dish.id}
        aria-label={dish.video_url ? `Reproducir vídeo de ${dish.name}` : `Ampliar foto de ${dish.name}`}
      >
        <MediaThumb dish={dish} sizes="(min-width: 900px) 320px, 42vw" />
      </button>
      <div className="strip__panel" data-flipped={flipped ? "true" : "false"} data-testid="strip-panel">
        <div className="flip">
          <div className="flip__face flip__front" inert={flipped}>
            <button
              ref={frontRef}
              type="button"
              className="strip__front"
              aria-expanded={flipped}
              aria-controls={backId}
              onClick={() => setFlipped(true)}
            >
              <span className="strip__name">{dish.name}</span>
              {dish.description && <span className="strip__desc">{dish.description}</span>}
              <span className="strip__row">
                <span className="price">{formatPrice(dish.price_cents, currency)}</span>
                <span className="strip__more">
                  <InfoIcon /> Ver información del plato
                </span>
              </span>
            </button>
          </div>
          <div className="flip__face flip__back" id={backId} inert={!flipped} aria-label={`Información de ${dish.name}`} role="region">
            <div className="strip__backhead">
              <span className="strip__backname">{dish.name}</span>
              <button
                ref={backBtnRef}
                type="button"
                className="strip__back"
                onClick={() => {
                  setFlipped(false);
                  requestAnimationFrame(() => frontRef.current?.focus({ preventScroll: true }));
                }}
              >
                <ChevronIcon dir="left" /> Volver
              </button>
            </div>
            <DishFacts dish={dish} compact />
          </div>
        </div>
      </div>
    </article>
  );
}

function DishDialog({
  state,
  categoryName,
  currency,
  onClose,
  onPlay,
}: {
  state: NonNullable<DialogState>;
  categoryName: string;
  currency: string;
  onClose: () => void;
  onPlay: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { dish, mode } = state;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const opener = document.activeElement as HTMLElement | null;
    el.showModal();
    const handle = () => onClose();
    el.addEventListener("close", handle);
    return () => {
      el.removeEventListener("close", handle);
      opener?.focus?.({ preventScroll: true });
    };
  }, [onClose]);
  const img = dish.photo_url ?? dish.poster_url;
  return (
    <dialog
      ref={ref}
      className={`dish-dialog dish-dialog--${mode}`}
      aria-labelledby={`dlg-${dish.id}`}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="dish-dialog__inner">
        <button type="button" className="dish-dialog__close" onClick={() => ref.current?.close()} aria-label="Cerrar">
          <CloseIcon />
        </button>
        {img && (
          <div className="dish-dialog__media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt={dish.photo_url ? `Foto de ${dish.name}` : ""} />
            {dish.video_url && (
              <button type="button" className="btn btn--accent dish-dialog__play" onClick={onPlay}>
                <PlayIcon size={18} /> Ver vídeo
              </button>
            )}
          </div>
        )}
        <div className="dish-dialog__body">
          <p className="dish-dialog__cat">{categoryName}</p>
          <h2 id={`dlg-${dish.id}`} className="dish-dialog__name">{dish.name}</h2>
          <p className="price price--lg">{formatPrice(dish.price_cents, currency)}</p>
          {dish.description && <p className="dish-dialog__desc">{dish.description}</p>}
          <DishFacts dish={dish} />
        </div>
      </div>
    </dialog>
  );
}

/** Blanco o casi negro según la luminancia del fondo. */
function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.4 ? "#1d1a16" : "#ffffff";
}

function lockSpy(ref: React.RefObject<number>, ms: number) {
  ref.current = Date.now() + ms;
}
function spyLocked(ref: React.RefObject<number>) {
  return Date.now() < ref.current;
}
