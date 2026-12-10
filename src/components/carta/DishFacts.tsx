import { ALLERGENS, BASIS_LABEL, DIETARY_TAGS, NUTRIENTS, type PublicDish } from "@/lib/menu";

/** Alérgenos, etiquetas dietéticas y nutrición: tres bloques separados. */
export function DishFacts({ dish, compact = false }: { dish: PublicDish; compact?: boolean }) {
  const allergens = dish.allergens;
  const tags = DIETARY_TAGS.filter((t) => dish.dietary_tags.includes(t.code));
  const nutrients = NUTRIENTS.filter((n) => typeof dish.nutrition?.[n.key] === "number");
  const H = compact ? "h4" : "h3";
  return (
    <div className={`facts${compact ? " facts--compact" : ""}`}>
      <section aria-label="Alérgenos" className="facts__block">
        <H className="facts__title">Alérgenos</H>
        {allergens === null ? (
          <p className="facts__warn" data-testid="allergens-unknown">
            Consulta al personal del restaurante
          </p>
        ) : allergens.length === 0 ? (
          <p className="facts__muted">El restaurante no declara alérgenos de declaración obligatoria.</p>
        ) : (
          <ul className="chips" data-testid="allergen-list">
            {ALLERGENS.filter((a) => allergens.includes(a.code)).map((a) => (
              <li key={a.code} className="chip chip--allergen">
                <span aria-hidden="true">{a.symbol}</span> {a.label}
              </li>
            ))}
          </ul>
        )}
      </section>
      {tags.length > 0 && (
        <section aria-label="Etiquetas dietéticas" className="facts__block">
          <H className="facts__title">Etiquetas dietéticas</H>
          <ul className="chips">
            {tags.map((t) => (
              <li key={t.code} className="chip chip--diet">
                <span aria-hidden="true">{t.symbol}</span> {t.label}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-label="Información nutricional" className="facts__block">
        <H className="facts__title">
          Información nutricional
          {nutrients.length > 0 && dish.nutrition_basis && (
            <span className="facts__basis"> ({BASIS_LABEL[dish.nutrition_basis]})</span>
          )}
        </H>
        {nutrients.length === 0 ? (
          <p className="facts__muted">No disponible.</p>
        ) : (
          <table className="nutri">
            <tbody>
              {nutrients.map((n) => (
                <tr key={n.key}>
                  <th scope="row">{n.label}</th>
                  <td>
                    {dish.nutrition[n.key]!.toLocaleString("es-ES")} {n.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
