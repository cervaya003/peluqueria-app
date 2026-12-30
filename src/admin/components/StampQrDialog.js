// «Dar sello con QR»: muestra un código que cambia cada 10 segundos. El cliente lo escanea con la cámara de su
// celular, se abre la página del negocio y el sello cae en su tarjeta. Aquí se ve el resultado al momento.
import qrcode from "qrcode-generator";
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPhone } from "../../core/textRules.js";
import { syncDialog } from "../../site/dialog.js";
import { createStampPass, getStampPass } from "../agendaStore.js";

const { dialog, div, h2, p, a, button, span } = van.tags;
const { svg, path } = van.tags("http://www.w3.org/2000/svg");

const POLL_MS = 1500;
const QUIET_ZONE = 4; // margen blanco que piden los lectores de QR

const target = van.state(null); // { phone, name, appointmentNumber, onDone }
const pass = van.state(null); // null = generando
let timer = null;
let session = 0;

export function openStampQr(options) {
  target.val = options;
  start();
}

function close() {
  session++;
  clearTimeout(timer);
  target.val = null;
}

/** Aplica la respuesta del servidor y vuelve a preguntar mientras se espera el escaneo. */
function follow(current, next) {
  if (current !== session) return;
  // El QR solo se vuelve a dibujar cuando cambia el código.
  if (next.status !== pass.rawVal?.status || next.token !== pass.rawVal?.token) pass.val = next;
  if (next.status === "used") target.rawVal?.onDone?.(next.customer);
  if (next.status !== "waiting") return;
  timer = setTimeout(async () => {
    try {
      follow(current, await getStampPass(next.id));
    } catch (error) {
      // Un corte breve de internet no cierra el QR; si el pase ya no existe, sí.
      follow(current, error.status === 0 ? next : { status: "failed", error: error.message });
    }
  }, POLL_MS);
}

async function start() {
  const current = ++session;
  clearTimeout(timer);
  pass.val = null;
  const { phone, appointmentNumber } = target.rawVal;
  try {
    follow(current, await createStampPass(phone, appointmentNumber));
  } catch (error) {
    follow(current, { status: "failed", error: error.message });
  }
}

function QrCode(text) {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const count = code.getModuleCount();
  let shape = "";
  for (let row = 0; row < count; row++) for (let column = 0; column < count; column++) if (code.isDark(row, column)) shape += `M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
  const size = count + QUIET_ZONE * 2;
  return svg({ viewBox: `0 0 ${size} ${size}`, class: "block w-full bg-white", "shape-rendering": "crispEdges", role: "img", "aria-label": "Código QR para sumar el sello" }, path({ d: shape, fill: "#000" }));
}

const Result = (icon, tone, title, text, action = null) =>
  div(
    { class: "grid min-h-72 place-items-center py-6 text-center" },
    div(span({ class: `mx-auto grid size-16 place-items-center rounded-full ${tone}` }, Icon(icon, "size-8")), p({ class: "mt-4 text-lg font-semibold" }, title), p({ class: "mt-1 text-sm text-zinc-500" }, text), action ? div({ class: "mt-5" }, action) : null),
  );

const Again = () => button({ type: "button", class: "btn-primary", onclick: start }, Icon("refresh", "size-4"), "Generar otro");

function Content() {
  const current = pass.val;
  if (!current) return div({ class: "grid min-h-72 place-items-center" }, div({ class: "size-8 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" }));
  if (current.status === "used") {
    const { customer, earned } = current;
    return Result("circleCheck", "bg-emerald-50 text-emerald-600", "¡Sello agregado!", earned ? "Completó su tarjeta y ganó una recompensa 🎁" : `Ya lleva ${customer.stamps} ${customer.stamps === 1 ? "sello" : "sellos"}.`, button({ type: "button", class: "btn-primary", onclick: close }, "Listo"));
  }
  if (current.status === "expired") return Result("clock", "bg-zinc-100 text-zinc-500", "Se acabó el tiempo", "Nadie escaneó el código.", Again());
  if (current.status === "failed") return Result("circleX", "bg-red-50 text-red-600", "No se agregó el sello", current.error, Again());

  const url = `${location.origin}/#/sello/${current.token}`;
  return div(
    // En desarrollo el celular no llega a esta computadora: tocar el QR abre el enlace aquí mismo.
    import.meta.env.DEV ? a({ href: url, target: "_blank", rel: "noopener", title: "Abrir enlace (solo en desarrollo)" }, QrCode(url)) : QrCode(url),
    div({ class: "h-1.5 overflow-hidden rounded-full bg-zinc-100" }, div({ class: "qr-countdown h-full rounded-full bg-zinc-900", style: `animation-duration:${current.codeMs}ms;animation-delay:${current.refreshInMs - current.codeMs}ms` })),
    p({ class: "mt-3 text-center text-sm text-zinc-600" }, "Pídele que lo escanee con la cámara de su celular."),
    p({ class: "mt-1 text-center text-xs text-zinc-400" }, "Cambia cada 10 segundos y solo sirve una vez."),
  );
}

export default function StampQrDialog() {
  return syncDialog(
    dialog(
      { class: "sheet-dialog m-auto w-[calc(100%-1.5rem)] max-w-sm rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-black/50 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none" },
      div(
        { class: "p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]" },
        div(
          { class: "mb-3 flex items-start justify-between gap-3" },
          div({ class: "min-w-0" }, h2({ class: "text-lg font-semibold" }, "Dar sello"), p({ class: "truncate text-sm text-zinc-500" }, () => (target.val ? [target.val.name, formatPhone(target.val.phone)].filter(Boolean).join(" · ") : ""))),
          button({ type: "button", class: "btn-icon", "aria-label": "Cerrar", onclick: close }, Icon("close", "size-5")),
        ),
        div({ class: "mx-auto max-w-xs" }, Content),
      ),
    ),
    () => target.val,
    close,
  );
}
