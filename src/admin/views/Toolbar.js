// Barra superior del panel. El día a día (Agenda y Clientes) va a la vista; editar la página, ver el sitio y
// salir van en el menú. «Publicar» y «Vista previa» solo aparecen mientras se edita la página.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { adminStore } from "../adminStore.js";
import { summarizeChanges } from "../changeSummary.js";
import { openDiscardDialog, openPublishDialog } from "../components/PublishDialog.js";
import { adminView, pendingCount as pendingAppointments } from "../agendaStore.js";

const { header, div, nav, p, span, a, button } = van.tags;

const isEditing = () => adminView.val === "editor";

/** Cuántos cambios hay sin publicar (número en el botón «Publicar»). */
const pendingCount = () =>
  adminStore.isDirty.val ? summarizeChanges(adminStore.published.val, adminStore.draft.val).reduce((sum, group) => sum + group.changes.length, 0) : 0;

const statusLabel = () => {
  if (adminStore.status.val === "loading") return "Cargando…";
  if (adminStore.status.val === "saving") return "Publicando…";
  return adminStore.isDirty.val ? "Cambios sin publicar" : "Todo publicado";
};

/** Número de citas que esperan confirmación. */
const PendingBadge = () => () =>
  pendingAppointments.val
    ? span(
        { class: "grid min-w-5 place-items-center rounded-full bg-amber-500 px-1 text-[11px] leading-5 font-semibold text-white tabular-nums", title: "Citas por confirmar" },
        pendingAppointments.val > 99 ? "99+" : pendingAppointments.val,
      )
    : span({ hidden: true });

const MainTab = (view, icon, label, badge) =>
  button(
    {
      type: "button",
      "aria-pressed": () => String(adminView.val === view),
      onclick: () => (adminView.val = view),
      class: () => `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${adminView.val === view ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900"}`,
    },
    Icon(icon, "size-4"),
    label,
    badge,
  );

function MainBar() {
  return div(
    { class: () => (isEditing() ? "hidden" : "flex min-w-0 flex-1 items-center gap-3") },
    span({ class: "grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-900 text-white" }, Icon("scissors", "size-4")),
    p({ class: "hidden min-w-0 truncate text-sm font-semibold sm:block" }, () => adminStore.draft.val?.business.name ?? "Panel"),
    nav(
      { class: "ml-auto flex shrink-0 rounded-xl bg-zinc-100 p-1", "aria-label": "Panel" },
      MainTab("agenda", "calendar", "Agenda", PendingBadge()),
      MainTab("clients", "users", "Clientes"),
    ),
    Menu(),
  );
}

function Menu() {
  const isOpen = van.state(false);
  const close = () => (isOpen.val = false);
  const itemClass = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-700 transition hover:bg-zinc-100";

  return div(
    { class: "relative shrink-0", onkeydown: (event) => event.key === "Escape" && close() },
    button(
      { type: "button", class: "btn-icon relative sm:size-9", title: "Más opciones", "aria-label": "Más opciones", "aria-expanded": () => String(isOpen.val), onclick: () => (isOpen.val = !isOpen.val) },
      Icon("menu", "size-5"),
      span({ class: () => (adminStore.isDirty.val ? "absolute top-1 right-1 size-2 rounded-full bg-amber-500" : "hidden") }),
    ),
    // Capa invisible: tocar fuera cierra el menú.
    div({ class: () => (isOpen.val ? "fixed inset-0" : "hidden"), onclick: close }),
    div(
      { class: () => (isOpen.val ? "absolute top-full right-0 mt-2 w-64 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl" : "hidden") },
      button(
        { type: "button", class: itemClass, onclick: () => { close(); adminView.val = "editor"; } },
        Icon("sliders", "size-4 shrink-0"),
        span(
          span({ class: "block" }, "Editar página"),
          span({ class: () => `block text-xs font-normal ${adminStore.isDirty.val ? "text-amber-600" : "text-zinc-400"}` }, () => (adminStore.isDirty.val ? "Hay cambios sin publicar" : "Servicios, equipo, horarios y diseño")),
        ),
      ),
      a({ href: "/", target: "_blank", rel: "noopener", class: itemClass, onclick: close }, Icon("external", "size-4 shrink-0"), "Ver mi página"),
      button({ type: "button", class: `${itemClass} border-t border-zinc-100`, onclick: adminStore.logout }, Icon("logout", "size-4 shrink-0"), "Cerrar sesión"),
    ),
  );
}

function EditorBar({ mobileMode }) {
  const isBusy = () => adminStore.status.val !== "idle";

  return div(
    { class: () => (isEditing() ? "flex min-w-0 flex-1 items-center gap-2 sm:gap-3" : "hidden") },
    button(
      { type: "button", class: "btn-secondary shrink-0 max-sm:px-2.5", title: "Volver a la agenda", "aria-label": "Volver a la agenda", onclick: () => (adminView.val = "agenda") },
      Icon("arrowLeft", "size-4"),
      span({ class: "hidden sm:inline" }, "Agenda"),
      PendingBadge(),
    ),
    div(
      { class: "min-w-0" },
      p({ class: "truncate text-sm font-semibold" }, "Editar página"),
      p(
        { class: "flex items-center gap-1.5 truncate text-xs whitespace-nowrap text-zinc-500" },
        span({ class: () => `size-1.5 shrink-0 rounded-full ${adminStore.isDirty.val ? "bg-amber-500" : "bg-emerald-500"}` }),
        statusLabel,
      ),
    ),
    div(
      { class: "ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2" },
      button(
        {
          type: "button",
          class: "btn-secondary max-sm:px-2.5 lg:hidden",
          "aria-label": () => (mobileMode.val === "edit" ? "Vista previa" : "Editar"),
          onclick: () => (mobileMode.val = mobileMode.val === "edit" ? "preview" : "edit"),
        },
        () => Icon(mobileMode.val === "edit" ? "eye" : "layout", "size-4"),
        () => span({ class: "hidden sm:inline" }, mobileMode.val === "edit" ? "Vista previa" : "Editar"),
      ),
      button(
        { type: "button", class: "btn-secondary hidden sm:inline-flex", disabled: () => !adminStore.isDirty.val || isBusy(), onclick: openDiscardDialog },
        "Descartar",
      ),
      button(
        { type: "button", class: "btn-primary", title: "Revisar cambios y publicar", disabled: () => !adminStore.isDirty.val || isBusy(), onclick: openPublishDialog },
        () => (adminStore.status.val === "saving" ? "Publicando…" : "Publicar"),
        () => {
          const count = pendingCount();
          return count && adminStore.status.val !== "saving"
            ? span({ class: "grid min-w-5 place-items-center rounded-full bg-white/20 px-1.5 text-[11px] leading-5 font-semibold tabular-nums" }, count)
            : span();
        },
      ),
    ),
  );
}

export default function Toolbar({ mobileMode }) {
  return header(
    // z-30: el menú se abre por encima del contenido de la agenda.
    { class: "relative z-30 flex h-14 shrink-0 items-center border-b border-zinc-200 bg-white px-3 sm:px-4" },
    MainBar(),
    EditorBar({ mobileMode }),
  );
}
