import van from "vanjs-core";
import { confirmDelete } from "../components/ConfirmDialog.js";
import ListActions from "../components/ListActions.js";
import SchemaForm from "../components/SchemaForm.js";
import { PanelHeader } from "../components/Panel.js";
import Icon from "../../ui/Icon.js";
import { moveItem } from "../../core/objectPath.js";
import { adminStore } from "../adminStore.js";
import { createStaff } from "../factories.js";
import { getStaffFields } from "../schemas.js";

const { div, button, img, span, p, label, input } = van.tags;

/** Interruptor en línea (mismo estilo que los del formulario). */
const Switch = ({ checked, onchange, title, hint, icon }) =>
  label(
    { class: "flex cursor-pointer items-start gap-3 rounded-2xl border border-zinc-200 bg-white p-4" },
    span({ class: "mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-zinc-100 text-zinc-600" }, Icon(icon, "size-4")),
    span({ class: "min-w-0 flex-1" }, span({ class: "block text-sm font-medium text-zinc-900" }, title), span({ class: "mt-0.5 block text-xs text-zinc-500" }, hint)),
    span(
      { class: "relative mt-1 shrink-0" },
      input({ type: "checkbox", class: "peer sr-only", checked, onchange: (event) => onchange(event.target.checked) }),
      span({ class: "block h-6 w-11 rounded-full bg-zinc-300 transition peer-checked:bg-zinc-900" }),
      span({ class: "absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" }),
    ),
  );

/** Chip que se prende/apaga: «En la página», «Recibe citas». */
const Chip = ({ on, text, icon, onclick, disabled = false }) =>
  button(
    {
      type: "button",
      disabled,
      onclick,
      "aria-pressed": String(on),
      class: `inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition disabled:opacity-40 ${on ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 bg-white text-zinc-400 line-through"}`,
    },
    Icon(icon, "size-3"),
    text,
  );

const thumb = (url) => (url ? `${url}${url.includes("unsplash") ? "?w=120&h=120&fit=crop&q=60" : ""}` : "");

export default function StaffPanel() {
  const selectedId = van.state(null);
  const version = van.state(0);
  const staff = () => adminStore.get("staff") ?? [];
  const commit = (next) => {
    adminStore.set("staff", next);
    version.val++;
  };

  function add() {
    const member = createStaff();
    commit([...staff(), member]);
    selectedId.val = member.id;
  }

  const update = (index, changes) => commit(staff().map((item, position) => (position === index ? { ...item, ...changes } : item)));

  // «El cliente elige» y «Recibe citas» van juntos: elegir solo tiene sentido si alguien recibe citas.
  const setChooseStaff = (value) => {
    adminStore.set("booking.chooseStaff", value);
    commit(staff().map((item) => ({ ...item, bookable: value })));
  };
  const toggleBookable = (index) => {
    const next = staff().map((item, position) => (position === index ? { ...item, bookable: item.bookable === false } : item));
    adminStore.set("booking.chooseStaff", next.some((item) => item.bookable !== false));
    commit(next);
  };

  async function remove(id) {
    const member = staff().find((item) => item.id === id);
    const confirmed = await confirmDelete({
      title: "¿Quitar a esta persona del equipo?",
      message: `Se quitará a «${member?.name || "sin nombre"}» del sitio y de las reservas. Sus citas ya agendadas se conservan en la Agenda.`,
      confirmLabel: "Quitar del equipo",
    });
    if (!confirmed) return;
    // Referencias: servicios que realizaba y fotos de la galería.
    adminStore.set("services", adminStore.get("services").map((service) => ({ ...service, staffIds: service.staffIds.filter((item) => item !== id) })));
    adminStore.set("gallery", (adminStore.get("gallery") ?? []).map((item) => (item.staffId === id ? { ...item, staffId: "" } : item)));
    commit(staff().filter((item) => item.id !== id));
    selectedId.val = null;
  }

  const Row = (member, index, list) =>
    div(
      { class: `flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-2 ${member.showInTeam !== false || member.bookable !== false ? "" : "opacity-50"}` },
      button(
        { type: "button", class: "flex min-w-0 flex-1 items-center gap-3 text-left", onclick: () => (selectedId.val = member.id) },
        div({ class: "grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-zinc-100 text-zinc-300" }, member.photoUrl ? img({ src: thumb(member.photoUrl), alt: "", class: "size-full object-cover" }) : Icon("user")),
        span(
          { class: "min-w-0" },
          span({ class: "block truncate text-sm font-medium text-zinc-900" }, member.name),
          span({ class: "block truncate text-xs text-zinc-500" }, member.role || "Sin puesto"),
        ),
      ),
      div(
        { class: "flex shrink-0 flex-col items-end gap-1" },
        Chip({ on: member.bookable !== false, text: "Recibe citas", icon: "calendar", onclick: () => toggleBookable(index) }),
      ),
      ListActions({
        // El ojo: si sale en «Conoce al equipo» de la página. No cambia sus citas.
        isVisible: member.showInTeam !== false,
        onToggle: () => update(index, { showInTeam: member.showInTeam === false }),
        onUp: index > 0 ? () => commit(moveItem(staff(), index, index - 1)) : null,
        onDown: index < list.length - 1 ? () => commit(moveItem(staff(), index, index + 1)) : null,
      }),
    );

  const List = () =>
    div(
      PanelHeader("Equipo", "Barberos y estilistas. Tú decides quién aparece en la página y quién recibe citas.", button({ type: "button", class: "btn-primary shrink-0", onclick: add }, Icon("plus", "size-4"), "Nuevo")),
      div(
        { class: "mb-5" },
        Switch({
          checked: staff().some((member) => member.bookable !== false),
          onchange: setChooseStaff,
          icon: "users",
          title: "El cliente elige con quién se atiende",
          hint: "Encendido: todos reciben citas y el cliente elige con quién. Apagado: nadie recibe citas a su nombre; las citas son del negocio, una a la vez.",
        }),
      ),
      p({ class: "mb-2 text-xs text-zinc-500" }, "El ojo: si sale en «Conoce al equipo» de la página. «Recibe citas»: si el cliente lo puede elegir. Al prender a alguien se prende el interruptor de arriba; al apagar a todos, se apaga."),
      () => {
        version.val;
        const list = staff();
        return list.length
          ? div({ class: "space-y-2" }, list.map((member, index) => Row(member, index, list)))
          : p({ class: "rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500" }, "Agrega al menos a una persona para recibir reservas.");
      },
    );

  const Editor = (index) =>
    div(
      button({ type: "button", class: "mb-5 inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-zinc-900", onclick: () => (selectedId.val = null) }, Icon("arrowLeft", "size-4"), "Todo el equipo"),
      SchemaForm(getStaffFields(adminStore.get("services")), `staff.${index}`),
      button({ type: "button", class: "btn-secondary mt-8 w-full text-red-600 hover:border-red-300 hover:text-red-700", onclick: () => remove(selectedId.rawVal) }, Icon("trash", "size-4"), "Quitar del equipo"),
    );

  return div(() => {
    version.val;
    adminStore.formVersion.val;
    const index = staff().findIndex((member) => member.id === selectedId.val);
    return index >= 0 ? Editor(index) : List();
  });
}
