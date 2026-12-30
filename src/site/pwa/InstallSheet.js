// Hoja inferior «Instala la app». En Android/Chrome lanza el aviso nativo; en iPhone explica
// «Compartir → Agregar a inicio». Se ofrece sola una vez después de reservar o al segundo ingreso, nunca al llegar.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { getIconUrl } from "../../core/siteSelectors.js";
import { applyUpdate, canInstall, isInstalled, isIos, promptInstall, rememberDismiss, updateReady } from "../../core/pwa.js";
import { syncDialog } from "../dialog.js";

const { dialog, div, p, h2, span, button, img, ol, li } = van.tags;

const open = van.state(false);
export const openInstallSheet = () => (open.val = true);

export function InstallSheet(site) {
  const close = () => {
    open.val = false;
    rememberDismiss();
  };
  const icon = getIconUrl(site.business);
  const benefits = [
    ["calendar", "Reserva en segundos"],
    ["stamp", "Tu tarjeta de lealtad siempre a la mano"],
    ["clock", "Tus citas y recordatorios en un toque"],
  ];
  return syncDialog(
    dialog(
      { class: "m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-black/50 backdrop:backdrop-blur-[2px] sm:m-auto sm:max-w-md" },
      div(
        { class: "animate-sheet-up rounded-t-[1.75rem] bg-surface p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-foreground sm:rounded-card" },
        span({ class: "mx-auto mb-5 block h-1 w-10 rounded-full bg-foreground/15 sm:hidden" }),
        div(
          { class: "flex flex-col items-center text-center" },
          icon
            ? img({ src: icon, alt: "", class: "size-16 rounded-2xl object-cover shadow-lg" })
            : span({ class: "grid size-16 place-items-center rounded-2xl bg-inverse text-primary shadow-lg" }, Icon("scissors", "size-8")),
          h2({ class: "mt-4 text-xl font-bold" }, `Instala ${site.business.name}`),
          p({ class: "mt-1 text-sm text-muted" }, "Se queda en tu pantalla de inicio como una app. No ocupa espacio."),
        ),
        () =>
          canInstall.val || !isIos
            ? div(
                div({ class: "mt-5 space-y-3" }, benefits.map(([name, text]) => p({ class: "flex items-center gap-3 text-sm" }, span({ class: "grid size-9 place-items-center rounded-full bg-accent-soft text-accent" }, Icon(name, "size-4")), text))),
                button(
                  {
                    type: "button",
                    class: "btn-primary mt-6 w-full",
                    disabled: () => !canInstall.val,
                    onclick: async () => {
                      await promptInstall();
                      open.val = false;
                    },
                  },
                  Icon("download", "size-4"),
                  () => (canInstall.val ? "Instalar app" : "Abre el menú del navegador → Instalar app"),
                ),
              )
            : ol(
                { class: "mt-5 space-y-3 text-sm" },
                li({ class: "flex items-center gap-3" }, span({ class: "grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent" }, "1"), span("Toca ", span({ class: "inline-flex translate-y-1 text-accent" }, Icon("share", "size-5")), " Compartir en la barra de Safari.")),
                li({ class: "flex items-center gap-3" }, span({ class: "grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent" }, "2"), span("Elige «Agregar a pantalla de inicio».")),
                li({ class: "flex items-center gap-3" }, span({ class: "grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent" }, "3"), span("Toca «Agregar». ¡Listo!")),
              ),
        button({ type: "button", class: "mt-3 w-full py-2 text-sm text-muted", onclick: close }, "Ahora no"),
      ),
    ),
    () => open.val && !isInstalled.val,
    close,
  );
}

/** Aviso «Nueva versión disponible» cuando el service worker trae una actualización. */
export function UpdateToast() {
  return () =>
    updateReady.val
      ? div(
          { class: "fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md animate-fade-up items-center gap-3 rounded-card bg-inverse p-3 pl-4 text-sm text-on-inverse shadow-2xl" },
          Icon("refresh", "size-5 shrink-0 text-primary"),
          span({ class: "flex-1" }, "Hay una versión nueva de la app."),
          button({ type: "button", class: "btn-primary min-h-9 px-4 text-xs", onclick: applyUpdate }, "Actualizar"),
        )
      : span();
}
