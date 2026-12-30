// Horario semanal: un renglón por día (lunes a domingo) con abierto/cerrado, apertura, cierre y descanso opcional.
// `path` apunta a la lista `schedule.days` (7 registros, 0 = domingo).
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { adminStore } from "../adminStore.js";

const { div, label, span, input, button, p } = van.tags;

const NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

const timeInput = (value, oninput, labelText) =>
  input({ type: "time", class: "field-input w-full min-w-0 px-2 tabular-nums", value: value ?? "", step: 300, "aria-label": labelText, oninput });

export default function ScheduleEditor(path) {
  const version = van.state(0);
  const days = () => adminStore.get(path) ?? [];
  const indexOf = (weekday) => days().findIndex((day) => day.day === weekday);
  const setField = (weekday, key, value, redraw = false) => {
    adminStore.set(`${path}.${indexOf(weekday)}.${key}`, value);
    if (redraw) version.val++;
  };

  function copyToAll(weekday) {
    const source = days()[indexOf(weekday)];
    adminStore.set(
      path,
      days().map((day) => (day.open || day.day === weekday ? { ...day, from: source.from, to: source.to, breakFrom: source.breakFrom, breakTo: source.breakTo } : day)),
    );
    version.val++;
    adminStore.notify("Horario copiado a los días abiertos");
  }

  return div(() => {
    version.val;
    return div(
      { class: "space-y-2" },
      ORDER.map((weekday) => {
        const day = days()[indexOf(weekday)];
        if (!day) return null;
        const hasBreak = Boolean(day.breakFrom || day.breakTo);
        return div(
          { class: `rounded-xl border p-3 ${day.open ? "border-zinc-200 bg-white" : "border-dashed border-zinc-200 bg-zinc-50"}` },
          div(
            { class: "flex items-center gap-3" },
            label(
              { class: "flex min-w-0 flex-1 cursor-pointer items-center gap-3" },
              span(
                { class: "relative shrink-0" },
                input({ type: "checkbox", class: "peer sr-only", checked: day.open, onchange: (event) => setField(weekday, "open", event.target.checked, true) }),
                span({ class: "block h-6 w-11 rounded-full bg-zinc-300 transition peer-checked:bg-zinc-900" }),
                span({ class: "absolute top-1 left-1 size-4 rounded-full bg-white shadow transition peer-checked:translate-x-5" }),
              ),
              span({ class: "text-sm font-medium text-zinc-800" }, NAMES[weekday]),
            ),
            day.open
              ? button({ type: "button", class: "btn-icon", title: "Copiar este horario a los días abiertos", "aria-label": "Copiar a los demás días", onclick: () => copyToAll(weekday) }, Icon("copy", "size-4"))
              : span({ class: "text-xs text-zinc-400" }, "Cerrado"),
          ),
          day.open
            ? div(
                { class: "mt-3 space-y-2" },
                div(
                  { class: "grid grid-cols-[1fr_auto_1fr] items-center gap-2" },
                  timeInput(day.from, (event) => setField(weekday, "from", event.target.value), `Apertura del ${NAMES[weekday]}`),
                  span({ class: "text-xs text-zinc-400" }, "a"),
                  timeInput(day.to, (event) => setField(weekday, "to", event.target.value), `Cierre del ${NAMES[weekday]}`),
                ),
                hasBreak
                  ? div(
                      { class: "grid grid-cols-[auto_1fr_auto_1fr_auto] items-center gap-2" },
                      span({ class: "text-xs text-zinc-500" }, "Descanso"),
                      timeInput(day.breakFrom, (event) => setField(weekday, "breakFrom", event.target.value), "Inicio del descanso"),
                      span({ class: "text-xs text-zinc-400" }, "a"),
                      timeInput(day.breakTo, (event) => setField(weekday, "breakTo", event.target.value), "Fin del descanso"),
                      button(
                        {
                          type: "button",
                          class: "btn-icon hover:text-red-600",
                          "aria-label": "Quitar descanso",
                          onclick: () => {
                            setField(weekday, "breakFrom", "");
                            setField(weekday, "breakTo", "", true);
                          },
                        },
                        Icon("close", "size-4"),
                      ),
                    )
                  : button(
                      {
                        type: "button",
                        class: "text-xs font-medium text-zinc-500 hover:text-zinc-900",
                        onclick: () => {
                          setField(weekday, "breakFrom", "14:00");
                          setField(weekday, "breakTo", "15:00", true);
                        },
                      },
                      "+ Agregar descanso (comida)",
                    ),
              )
            : null,
        );
      }),
      p({ class: "pt-1 text-xs text-zinc-400" }, "Las horas se toman en la zona horaria del negocio (Negocio → Región)."),
    );
  });
}
