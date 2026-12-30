// Tarjeta de lealtad en el panel (detalle de la cita y ficha del cliente): dar sello con QR, agregar o quitar.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { addStamps, busyAction, removeStamp } from "../agendaStore.js";
import ActionIcon from "./ActionIcon.js";
import { openStampQr } from "./StampQrDialog.js";

const { div, p, span, button } = van.tags;

const GHOST = "btn-secondary border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20 hover:text-white";
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/**
 * `appointment`: cita a la que corresponde el sello del QR (así no se suma otra vez al completarla).
 * `onChange(customer)`: la tarjeta cambió. `reward`: botón para usar la recompensa. `footer`: algo más al final.
 */
export default function LoyaltyPanel({ customer, config, appointment = null, onChange, reward = null, footer = null }) {
  const isBusy = () => Boolean(busyAction.val);
  const alreadyStamped = Boolean(appointment) && (Boolean(appointment.stampedAt) || appointment.status === "completed");
  const isOpen = !appointment || ["pending", "confirmed"].includes(appointment.status);
  const update = async (action) => {
    const updated = await action;
    if (updated) onChange(updated);
  };

  return div(
    { class: "rounded-2xl bg-zinc-900 p-4 text-white sm:p-5" },
    div(
      { class: "flex items-center justify-between gap-3" },
      p({ class: "flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-300 uppercase" }, Icon("stamp", "size-4"), config.title || "Tarjeta de lealtad"),
      p({ class: "text-xs text-white/60" }, plural(customer.visits, "visita", "visitas")),
    ),
    p({ class: "mt-2 text-xl font-semibold tabular-nums" }, `${customer.stamps} de ${config.stampsRequired} sellos`),
    div(
      { class: "mt-3 flex flex-wrap gap-1.5", "aria-hidden": "true" },
      Array.from({ length: config.stampsRequired }, (_, index) => span({ class: `size-6 rounded-md ${index < customer.stamps ? "bg-amber-400" : "border border-dashed border-white/30"}` })),
    ),
    p(
      { class: `mt-3 text-sm ${customer.rewardsAvailable ? "font-semibold text-amber-300" : "text-white/60"}` },
      customer.rewardsAvailable ? `🎁 ${plural(customer.rewardsAvailable, "recompensa disponible", "recompensas disponibles")}: ${config.rewardText}` : `${config.rewardText} al juntar ${config.stampsRequired}.`,
    ),
    isOpen && !alreadyStamped
      ? button(
          {
            type: "button",
            class: "btn-primary mt-4 w-full bg-amber-400 py-3 text-zinc-900 hover:bg-amber-300",
            disabled: isBusy,
            onclick: () => openStampQr({ phone: customer.phone, name: customer.name, appointmentNumber: appointment?.number, onDone: onChange }),
          },
          Icon("grid", "size-4"),
          "Dar sello con QR",
        )
      : null,
    div(
      { class: "mt-2 grid grid-cols-2 gap-2" },
      button({ type: "button", class: GHOST, disabled: () => isBusy() || !(customer.stamps || customer.rewardsAvailable), onclick: () => update(removeStamp(customer.phone)) }, ActionIcon("unstamp", "minus"), "Quitar sello"),
      button({ type: "button", class: GHOST, disabled: isBusy, onclick: () => update(addStamps(customer.phone, 1, "Agregado en el panel")) }, ActionIcon("stamp", "plus"), "Agregar sello"),
    ),
    reward,
    alreadyStamped
      ? p({ class: "mt-3 flex items-center gap-1.5 text-xs text-emerald-300" }, Icon("circleCheck", "size-4"), appointment.stampedAt ? "Ya recibió el sello de esta cita." : "Esta cita ya está completada.")
      : appointment && isOpen
        ? p({ class: "mt-3 text-xs text-white/60" }, "Si no usas el QR, el sello se suma solo al marcar «Completada». Nunca se suma dos veces.")
        : null,
    footer,
  );
}
