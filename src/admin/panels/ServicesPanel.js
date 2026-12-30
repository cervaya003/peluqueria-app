import van from "vanjs-core";
import { confirmDelete } from "../components/ConfirmDialog.js";
import ListActions from "../components/ListActions.js";
import SchemaForm from "../components/SchemaForm.js";
import { PanelHeader } from "../components/Panel.js";
import Icon from "../../ui/Icon.js";
import { formatPrice } from "../../core/format.js";
import { moveItem } from "../../core/objectPath.js";
import { adminStore } from "../adminStore.js";
import { createService } from "../factories.js";
import { getServiceFields } from "../schemas.js";

const { div, button, img, span, p, label, input } = van.tags;

const thumb = (url) => (url ? `${url}${url.includes("unsplash") ? "?w=120&q=60" : ""}` : "");
const duration = (minutes) => (minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}` : `${minutes} min`);

/** Destacado (estrella) y visible (ojo) arriba del formulario del servicio. */
function ServiceFlags(index) {
  const featured = van.state(Boolean(adminStore.get(`services.${index}.featured`)));
  const active = van.state(adminStore.get(`services.${index}.active`) !== false);
  const chip = (state, path, on, off, icon) =>
    button(
      {
        type: "button",
        "aria-pressed": () => String(state.val),
        onclick: () => {
          state.val = !state.val;
          adminStore.set(path, state.val);
        },
        class: () => `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${state.val ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"}`,
      },
      Icon(icon, "size-4"),
      () => (state.val ? on : off),
    );
  return div(
    { class: "mb-5 flex flex-wrap gap-2" },
    chip(featured, `services.${index}.featured`, "Destacado", "Destacar", "star"),
    chip(active, `services.${index}.active`, "Visible", "Oculto", "eye"),
  );
}

export default function ServicesPanel() {
  const selectedId = van.state(null);
  const version = van.state(0);
  const filter = van.state("");
  const services = () => adminStore.get("services");
  const commit = (next) => {
    adminStore.set("services", next);
    version.val++;
  };

  function add() {
    const [firstCategory] = adminStore.get("categories");
    if (!firstCategory) return adminStore.notify("Crea una categoría antes de agregar servicios.", "error");
    const service = createService(firstCategory.id);
    commit([...services(), service]);
    selectedId.val = service.id;
  }

  async function remove(id) {
    const service = services().find((item) => item.id === id);
    const confirmed = await confirmDelete({
      title: "¿Eliminar este servicio?",
      message: `Se eliminará «${service?.name || "Servicio sin nombre"}». Las citas ya reservadas no se borran.`,
      confirmLabel: "Eliminar servicio",
    });
    if (!confirmed) return;
    // También se quita de la tarjeta de lealtad y de las fotos de la galería ligadas a él.
    adminStore.set("loyalty.serviceIds", (adminStore.get("loyalty.serviceIds") ?? []).filter((item) => item !== id));
    adminStore.set("gallery", (adminStore.get("gallery") ?? []).map((item) => (item.serviceId === id ? { ...item, serviceId: "" } : item)));
    commit(services().filter((item) => item.id !== id));
    selectedId.val = null;
  }

  const Row = (service, index, list) =>
    div(
      { class: `flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-2 ${service.active ? "" : "opacity-50"}` },
      button(
        { type: "button", class: "flex min-w-0 flex-1 items-center gap-3 text-left", onclick: () => (selectedId.val = service.id) },
        div({ class: "grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-zinc-100 text-zinc-300" }, service.imageUrl ? img({ src: thumb(service.imageUrl), alt: "", class: "size-full object-cover" }) : Icon("scissors")),
        span(
          { class: "min-w-0" },
          span({ class: "block truncate text-sm font-medium text-zinc-900" }, service.featured ? "★ " : "", service.name),
          span({ class: "block text-xs text-zinc-500" }, formatPrice(adminStore.get("business"), service.price, service.priceFrom), " · ", duration(service.durationMin)),
        ),
      ),
      list
        ? ListActions({
            onUp: index > 0 ? () => commit(moveItem(services(), index, index - 1)) : null,
            onDown: index < list.length - 1 ? () => commit(moveItem(services(), index, index + 1)) : null,
          })
        : null,
    );

  const List = () =>
    div(
      PanelHeader("Servicios", "Toca un servicio para editarlo. El orden aquí es el orden de la carta.", button({ type: "button", class: "btn-primary shrink-0", onclick: add }, Icon("plus", "size-4"), "Nuevo")),
      label(
        { class: "relative mb-3 block" },
        span({ class: "pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-zinc-400" }, Icon("search", "size-4")),
        input({ class: "field-input", style: "padding-left:2.25rem", placeholder: "Buscar servicio", value: filter.rawVal, oninput: (event) => (filter.val = event.target.value) }),
      ),
      () => {
        version.val;
        const list = services();
        const query = filter.val.trim().toLowerCase();
        if (!list.length) return p({ class: "rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500" }, "Aún no hay servicios.");
        // Con búsqueda no se puede reordenar (las flechas moverían posiciones que no se ven).
        if (query) return div({ class: "space-y-2" }, list.filter((service) => service.name.toLowerCase().includes(query)).map((service, index) => Row(service, index, null)));
        return div({ class: "space-y-2" }, list.map((service, index) => Row(service, index, list)));
      },
    );

  const Editor = (index) =>
    div(
      button({ type: "button", class: "mb-5 inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-zinc-900", onclick: () => (selectedId.val = null) }, Icon("arrowLeft", "size-4"), "Todos los servicios"),
      ServiceFlags(index),
      SchemaForm(getServiceFields(adminStore.get("categories"), adminStore.get("staff") ?? []), `services.${index}`),
      button({ type: "button", class: "btn-secondary mt-8 w-full text-red-600 hover:border-red-300 hover:text-red-700", onclick: () => remove(selectedId.rawVal) }, Icon("trash", "size-4"), "Eliminar servicio"),
    );

  return div(() => {
    version.val;
    adminStore.formVersion.val;
    const index = services().findIndex((service) => service.id === selectedId.val);
    return index >= 0 ? Editor(index) : List();
  });
}
