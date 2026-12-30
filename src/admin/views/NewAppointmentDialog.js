// «Nueva cita» desde el panel: cliente que llega sin cita o que reserva por teléfono/WhatsApp.
// Usa la misma disponibilidad que el sitio (sin anticipación mínima) y aparta el horario igual.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice } from "../../core/format.js";
import { formatTime } from "../../core/time.js";
import { PHONE_COUNTRIES, dialOf, filters } from "../../core/textRules.js";
import { syncDialog } from "../../site/dialog.js";
import { getBookingPool } from "../../core/siteSelectors.js";
import { adminStore } from "../adminStore.js";
import { adminAvailability, agendaDate, createAppointment, todayIso } from "../agendaStore.js";

const { dialog, div, form, h2, p, label, span, input, select, option, button, textarea } = van.tags;

const open = van.state(false);
export const openNewAppointment = () => (open.val = true);

const emptyForm = () => ({ name: "", country: "MX", phone: "", email: "", services: [], staff: "any", date: agendaDate.rawVal || todayIso(), time: "", notes: "", notify: true });

export default function NewAppointmentDialog() {
  const value = van.state(emptyForm());
  const slots = van.state([]);
  const slotsStatus = van.state("idle");
  const saving = van.state(false);
  const close = () => (open.val = false);

  const set = (patch) => (value.val = { ...value.val, ...patch });
  const site = () => adminStore.draft.rawVal;

  async function refreshSlots() {
    const current = value.rawVal;
    if (!current.services.length || !current.date) {
      slots.val = [];
      slotsStatus.val = "idle";
      return;
    }
    slotsStatus.val = "loading";
    try {
      const result = await adminAvailability({ date: current.date, services: current.services, staff: current.staff });
      slots.val = result.slots;
      slotsStatus.val = result.slots.length ? "ready" : "empty";
    } catch (error) {
      slots.val = [];
      slotsStatus.val = "empty";
      adminStore.notify(error.message, "error");
    }
  }

  // Al abrir: formulario limpio con el día que se está viendo en la agenda.
  van.derive(() => {
    if (open.val) {
      value.val = emptyForm();
      slots.val = [];
      slotsStatus.val = "idle";
    }
  });

  const canSave = () => {
    const current = value.val;
    return current.name.trim().length >= 2 && current.phone.replace(/\D/g, "").length === 10 && current.services.length && current.time && !saving.val;
  };

  async function save(event) {
    event.preventDefault();
    if (!canSave()) return;
    const current = value.rawVal;
    saving.val = true;
    try {
      await createAppointment({
        customer: { name: current.name.trim(), phone: `${dialOf(current.country)}${current.phone.replace(/\D/g, "")}`, email: current.email.trim() },
        serviceIds: current.services,
        staffId: current.staff,
        date: current.date,
        time: current.time,
        notes: current.notes.trim(),
        notifyCustomer: current.notify && Boolean(current.email.trim()),
      });
      close();
    } catch (error) {
      adminStore.notify(error.message, "error");
      refreshSlots();
    } finally {
      saving.val = false;
    }
  }

  const Field = (text, control) => label({ class: "block" }, span({ class: "mb-1.5 block text-xs font-medium text-zinc-600" }, text), control);

  return syncDialog(
    dialog(
      { class: "sheet-dialog m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto overscroll-contain rounded-2xl max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none bg-white p-0 shadow-2xl backdrop:bg-black/40" },
      () => {
        if (!open.val || !site()) return div();
        const services = site().services.filter((service) => service.active !== false);
        const staff = getBookingPool(site());
        return form(
          { onsubmit: save },
          div(
            { class: "sticky top-0 z-10 flex items-center justify-between border-b border-zinc-100 bg-white px-5 py-4" },
            h2({ class: "text-lg font-semibold" }, "Nueva cita"),
            button({ type: "button", class: "btn-icon", onclick: close, "aria-label": "Cerrar" }, Icon("close", "size-5")),
          ),
          div(
            { class: "space-y-4 p-5" },
            Field("Nombre del cliente", input({ class: "field-input", required: true, maxlength: 80, value: value.rawVal.name, oninput: (event) => set({ name: event.target.value }) })),
            Field(
              "Teléfono",
              div(
                { class: "flex gap-2" },
                select({ class: "field-input w-28 shrink-0", onchange: (event) => set({ country: event.target.value }) }, PHONE_COUNTRIES.map((country) => option({ value: country.code }, `${country.code} ${country.dial}`))),
                input({
                  class: "field-input",
                  type: "tel",
                  inputmode: "numeric",
                  placeholder: "10 dígitos",
                  maxlength: 14,
                  oninput: (event) => {
                    event.target.value = filters.phone(event.target.value);
                    set({ phone: event.target.value });
                  },
                }),
              ),
            ),
            Field("Correo (opcional)", input({ class: "field-input", type: "email", maxlength: 120, oninput: (event) => set({ email: event.target.value.trim() }) })),
            Field(
              "Servicios",
              div(
                { class: "flex flex-wrap gap-2" },
                services.map((service) =>
                  button(
                    {
                      type: "button",
                      "aria-pressed": () => String(value.val.services.includes(service.id)),
                      onclick: () => {
                        const list = value.rawVal.services;
                        set({ services: list.includes(service.id) ? list.filter((id) => id !== service.id) : [...list, service.id], time: "" });
                        refreshSlots();
                      },
                      class: () => `rounded-full border px-3 py-1.5 text-sm transition ${value.val.services.includes(service.id) ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 hover:border-zinc-400"}`,
                    },
                    service.name,
                    span({ class: "ml-1 opacity-60" }, formatPrice(site().business, service.price)),
                  ),
                ),
              ),
            ),
            div(
              { class: "grid grid-cols-2 gap-3" },
              Field(
                "Con quién",
                select(
                  {
                    class: "field-input",
                    onchange: (event) => {
                      set({ staff: event.target.value, time: "" });
                      refreshSlots();
                    },
                  },
                  option({ value: "any" }, "Cualquiera"),
                  staff.map((member) => option({ value: member.id }, member.name)),
                ),
              ),
              Field(
                "Día",
                input({
                  class: "field-input",
                  type: "date",
                  value: value.rawVal.date,
                  onchange: (event) => {
                    set({ date: event.target.value, time: "" });
                    refreshSlots();
                  },
                }),
              ),
            ),
            Field("Hora", () => {
              if (slotsStatus.val === "idle") return p({ class: "text-sm text-zinc-400" }, "Elige servicios y día para ver los horarios libres.");
              if (slotsStatus.val === "loading") return div({ class: "size-5 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" });
              if (slotsStatus.val === "empty") return p({ class: "text-sm text-zinc-500" }, "No hay horarios libres ese día con esa selección.");
              return div(
                { class: "grid max-h-48 grid-cols-4 gap-1.5 overflow-y-auto" },
                slots.val.map((slot) =>
                  button(
                    {
                      type: "button",
                      onclick: () => set({ time: slot.time }),
                      class: () => `rounded-lg border px-2 py-1.5 text-sm tabular-nums transition ${value.val.time === slot.time ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 hover:border-zinc-400"}`,
                    },
                    formatTime(slot.time, site().business.locale),
                  ),
                ),
              );
            }),
            Field("Notas (opcional)", textarea({ class: "field-input min-h-16", maxlength: 500, oninput: (event) => set({ notes: event.target.value }) })),
            label(
              { class: "flex items-center gap-2 text-sm text-zinc-600" },
              input({ type: "checkbox", checked: true, onchange: (event) => set({ notify: event.target.checked }) }),
              "Mandarle la confirmación por correo (si dejó correo)",
            ),
          ),
          div(
            { class: "sticky bottom-0 flex justify-end gap-2 border-t border-zinc-100 bg-zinc-50 px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" },
            button({ type: "button", class: "btn-secondary", onclick: close }, "Cancelar"),
            button({ type: "submit", class: "btn-primary", disabled: () => !canSave() }, () => (saving.val ? Icon("loader", "size-4 animate-spin") : span({ hidden: true })), () => (saving.val ? "Guardando…" : "Agendar cita")),
          ),
        );
      },
    ),
    () => open.val,
    close,
  );
}
