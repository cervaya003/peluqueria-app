// Avisos flotantes del panel: resultado de una acción (Toast) y «Cargando…» (LoadingNotice).
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { activity } from "../activity.js";
import { adminStore } from "../adminStore.js";

const { div } = van.tags;

const TONES = {
  info: "bg-zinc-900 text-white",
  success: "bg-emerald-600 text-white",
  error: "bg-red-600 text-white",
};

const LAYER = "pointer-events-none fixed inset-x-0 z-50 m-0 flex h-auto w-full justify-center overflow-visible border-0 bg-transparent px-4 py-0";

/**
 * Una ventana (<dialog>) tapa todo lo demás sin importar el z-index. Como «popover», el aviso se vuelve a
 * poner hasta arriba cada vez que cambia, así se ve también con una ventana abierta.
 */
function onTop(element, value) {
  element.popover = "manual";
  van.derive(() => {
    if (!value() || !element.isConnected || !element.showPopover) return;
    if (element.matches(":popover-open")) element.hidePopover();
    element.showPopover();
  });
  return element;
}

export default function Toast() {
  return onTop(
    div({ class: `${LAYER} top-auto bottom-24 lg:bottom-6`, role: "status", "aria-live": "polite" }, () => {
      const notice = adminStore.notice.val;
      return notice ? div({ class: `max-w-md rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${TONES[notice.type] ?? TONES.info}` }, notice.message) : div();
    }),
    () => adminStore.notice.val,
  );
}

export function LoadingNotice() {
  return onTop(
    div({ class: `${LAYER} top-16 bottom-auto`, role: "status", "aria-live": "polite" }, () =>
      activity.val
        ? div({ class: "flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg" }, Icon("loader", "size-4 animate-spin"), activity.val)
        : div(),
    ),
    () => activity.val,
  );
}
