// Tarjeta de lealtad estilo «pase premium»: fondo oscuro, sellos de latón y la recompensa al final.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";

const { div, p, span, h3 } = van.tags;

/**
 * `stamps`: sellos actuales. `required`: sellos para la recompensa. `rewards`: recompensas disponibles.
 * `animateLast`: el último sello cae con animación (al cargar el perfil).
 */
export default function LoyaltyCard({ business, loyalty, stamps = 0, rewards = 0, title, subtitle, footer = null, animateLast = false, compact = false }) {
  const required = loyalty.stampsRequired;
  const left = Math.max(0, required - stamps);
  const columns = required <= 8 ? "grid-cols-4" : required <= 10 ? "grid-cols-5" : "grid-cols-6";

  return div(
    { class: "grain relative overflow-hidden rounded-card bg-inverse p-5 text-on-inverse shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] sm:p-6" },
    div({ class: "pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-primary/20 blur-3xl", "aria-hidden": "true" }),
    div(
      { class: "relative flex items-start justify-between gap-3" },
      div(
        p({ class: "kicker flex items-center gap-2 text-primary" }, Icon("stamp", "size-4"), loyalty.title || business.name),
        h3({ class: "mt-2 text-xl leading-tight font-bold sm:text-2xl" }, title ?? `Llevas ${stamps} de ${required} visitas`),
        p({ class: "mt-1 text-sm text-on-inverse/65" }, subtitle ?? (left ? `${left === 1 ? "Te falta 1 visita" : `Te faltan ${left} visitas`} · ${loyalty.rewardText}` : loyalty.rewardText)),
      ),
      rewards
        ? span({ class: "kicker shrink-0 animate-pop rounded-button bg-primary px-3 py-1.5 text-[10px] text-on-primary" }, Icon("gift", "mr-1 inline size-3.5"), `${rewards} lista${rewards === 1 ? "" : "s"}`)
        : null,
    ),
    div(
      { class: `relative mt-5 grid gap-2.5 ${columns}`, role: "img", "aria-label": `${stamps} de ${required} sellos` },
      Array.from({ length: required }, (_, index) => {
        const filled = index < stamps;
        const isReward = index === required - 1;
        return span(
          {
            class: `grid aspect-square place-items-center rounded-[min(var(--radius-card),0.75rem)] ${
              filled ? `bg-primary text-inverse ${animateLast && index === stamps - 1 ? "animate-stamp" : ""}` : "border-[1.5px] border-dashed border-on-inverse/25 bg-white/5 text-on-inverse/35"
            } ${compact ? "text-xs" : "text-sm"}`,
            style: filled && animateLast ? `animation-delay:${200 + index * 40}ms` : "",
          },
          filled ? Icon("scissors", compact ? "size-4" : "size-5") : isReward ? Icon("gift", "size-4") : span({ class: "tabular font-semibold" }, index + 1),
        );
      }),
    ),
    footer ? div({ class: "relative mt-5 border-t border-primary/25 pt-4" }, footer) : null,
  );
}
