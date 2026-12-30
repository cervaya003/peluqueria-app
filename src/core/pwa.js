// App instalable (PWA): service worker, aviso de instalación y manifiesto dinámico.
//
// - Android / Chrome / Edge: el navegador dispara `beforeinstallprompt`; lo guardamos y mostramos nuestro propio
//   botón «Instalar app» en el momento oportuno (no un aviso intrusivo al entrar).
// - iPhone / iPad (Safari): no existe ese evento; se muestran las instrucciones «Compartir → Agregar a inicio».
// - El manifiesto lo arma el API con el nombre, colores e ícono que el dueño configura en el panel.
import van from "vanjs-core";
import { API_URL } from "./apiClient.js";

const DISMISS_KEY = "barberia.install.dismissedAt";
const DISMISS_DAYS = 7;

/** El evento guardado para lanzar la instalación cuando el usuario toque «Instalar». */
let deferredPrompt = null;

export const canInstall = van.state(false);
export const isInstalled = van.state(window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);
export const updateReady = van.state(false);

const userAgent = navigator.userAgent || "";
export const isIos = /iphone|ipad|ipod/i.test(userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isSafari = /safari/i.test(userAgent) && !/crios|fxios|edgios/i.test(userAgent);
/** En iPhone solo Safari puede instalar: mostramos la guía ahí. */
export const showIosGuide = isIos && isSafari && !isInstalled.val;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredPrompt = event;
  canInstall.val = true;
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  canInstall.val = false;
  isInstalled.val = true;
});

/** Lanza el aviso nativo de instalación. Devuelve true si el usuario aceptó. */
export async function promptInstall() {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice.catch(() => ({ outcome: "dismissed" }));
  deferredPrompt = null;
  canInstall.val = false;
  return outcome === "accepted";
}

export function wasDismissedRecently() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return at && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function rememberDismiss() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // Almacenamiento bloqueado: se volverá a ofrecer.
  }
}

/** Pone el <link rel="manifest"> que arma el API (nombre, colores e ícono del negocio). */
export function linkManifest(app = "site") {
  if (!API_URL) return;
  let link = document.querySelector('link[rel="manifest"]');
  if (!link) {
    link = Object.assign(document.createElement("link"), { rel: "manifest" });
    document.head.append(link);
  }
  link.href = `${API_URL}/pwa/manifest.webmanifest?app=${app}`;
}

/** Color de la barra del navegador / de la app instalada. */
export function setThemeColor(color) {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = Object.assign(document.createElement("meta"), { name: "theme-color" });
    document.head.append(meta);
  }
  meta.content = color;
}

let registration = null;

/** Registra el service worker (solo en producción: en desarrollo estorba la recarga en caliente de Vite). */
export function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || import.meta.env.DEV) return;
  window.addEventListener("load", async () => {
    try {
      registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      // Una versión nueva quedó instalada y esperando: ofrecemos actualizar.
      const watch = (worker) =>
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) updateReady.val = true;
        });
      if (registration.waiting && navigator.serviceWorker.controller) updateReady.val = true;
      watch(registration.installing);
      registration.addEventListener("updatefound", () => watch(registration.installing));
      // Revisa si hay versión nueva cada hora mientras la app esté abierta.
      setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000);
    } catch (error) {
      console.warn("No se pudo registrar el service worker", error);
    }
  });

  // Solo se recarga al ACTUALIZAR (ya había un service worker). En la primera visita, `clients.claim()`
  // también dispara este evento y recargar ahí haría perder lo que el usuario estaba escribiendo.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (refreshing || !hadController) return;
    refreshing = true;
    location.reload();
  });
}

/** Activa la versión nueva (el service worker en espera) y recarga. */
export function applyUpdate() {
  registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
}
