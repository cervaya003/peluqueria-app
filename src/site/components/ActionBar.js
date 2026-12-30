// Barra de acción fija (Detalle de servicio y Reservar). En el celular ocupa el lugar del menú inferior
// (ver Shell): nunca hay dos barras encimadas. `trailing`: el botón principal.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { Container } from "./ui.js";

const { div, p, button } = van.tags;

export default function ActionBar({ label, value, onBack = null, trailing }) {
  return div(
    { class: "fixed inset-x-0 bottom-0 z-30 border-t border-foreground/8 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl" },
    Container(
      div(
        { class: "flex items-center gap-3 py-2.5" },
        onBack
          ? button({ type: "button", onclick: onBack, class: "-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-foreground/5 lg:hidden", "aria-label": "Regresar" }, Icon("arrowLeft", "size-5"))
          : null,
        div(
          { class: "min-w-0 flex-1" },
          p({ class: "kicker truncate text-[9px] text-muted" }, label),
          p({ class: "tabular truncate text-lg leading-tight font-bold" }, value),
        ),
        trailing,
      ),
    ),
  );
}
