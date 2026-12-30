// Carta de servicios: buscador, filtros por categoría y tarjetas con «+» para ir armando la cita.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { getSectionProps, getUsedCategories, getVisibleServices } from "../../core/siteSelectors.js";
import { ServiceList } from "../components/ServiceCard.js";
import { Container, EmptyState } from "../components/ui.js";

const { section, div, p, h1, input, label, button, span } = van.tags;

// A nivel de módulo: el filtro se conserva al volver de un detalle.
const category = van.state("");
const query = van.state("");

const normalize = (text = "") => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function ServicesPage(site) {
  const props = getSectionProps(site, "services") ?? {};
  const categories = getUsedCategories(site);
  const all = getVisibleServices(site);
  const style = props.cardStyle ?? "list";

  const filtered = () => {
    const words = normalize(query.val).split(/\s+/).filter(Boolean);
    return all.filter(
      (service) =>
        (!category.val || service.categoryId === category.val) &&
        words.every((word) => normalize(`${service.name} ${service.description} ${service.badge}`).includes(word)),
    );
  };

  return section(
    { class: "pt-4 pb-6" },
    Container(
      div(
        { class: "flex items-start justify-between gap-3" },
        div(p({ class: "kicker text-accent" }, props.eyebrow || "Catálogo"), h1({ class: "mt-1 text-4xl font-extrabold tracking-tight uppercase sm:text-5xl" }, "Servicios")),
      ),
      site.business.description ? p({ class: "mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base" }, site.business.description) : null,
      label(
        { class: "plate mt-5 flex h-14 items-center gap-3 px-4" },
        Icon("search", "size-5 shrink-0 text-muted"),
        input({
          type: "search",
          value: query.val,
          placeholder: "Buscar servicio o estilo…",
          "aria-label": "Buscar servicio",
          class: "h-full w-full bg-transparent outline-none placeholder:text-muted/70",
          oninput: (event) => (query.val = event.target.value),
        }),
      ),
      categories.length > 1
        ? div(
            { class: "no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" },
            [{ id: "", name: "Todos" }, ...categories].map((item) =>
              button({ type: "button", class: "chip", "aria-pressed": () => String(category.val === item.id), onclick: () => (category.val = item.id) }, item.name, () =>
                category.val === item.id && !item.id ? span({ class: "size-1.5 rounded-full bg-primary" }) : span(),
              ),
            ),
          )
        : null,
      () => {
        const list = filtered();
        return div(
          { class: "mt-6" },
          list.length ? ServiceList(list, site.business, { style, columns: props.columns }) : EmptyState("search", "Sin resultados", "Prueba con otra palabra o categoría."),
        );
      },
      site.business.amenities?.length
        ? div(
            { class: "mt-8 flex items-start gap-3 rounded-card bg-accent-soft/60 p-5" },
            Icon("diamond", "mt-0.5 size-5 shrink-0 text-accent"),
            div(p({ class: "text-sm font-semibold" }, "Incluido en tu visita"), p({ class: "mt-0.5 text-sm text-muted" }, site.business.amenities.join(" · "))),
          )
        : null,
    ),
  );
}
