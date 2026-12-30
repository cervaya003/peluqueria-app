import van from "vanjs-core";
import "../styles/site.css";
import App from "./App.js";
import { metaStore } from "../core/metaStore.js";
import { IS_PREVIEW, previewChannel } from "../core/previewChannel.js";
import { siteStore } from "../core/siteStore.js";
import { applyTheme } from "../core/theme.js";
import { setFavicon } from "../core/favicon.js";
import { getIconUrl } from "../core/siteSelectors.js";
import { linkManifest, registerServiceWorker, setThemeColor } from "../core/pwa.js";
import { restore } from "./profile/profileStore.js";

van.derive(() => {
  const site = siteStore.site.val;
  if (!site) return;

  const colors = applyTheme(site.theme);
  const { name, tagline } = site.business;
  document.title = tagline ? `${name} · ${tagline}` : name;
  // Ícono de la pestaña: el que suba el dueño (o su logo); si no hay, el de tijeras por defecto.
  setFavicon(getIconUrl(site.business) || "/icons/favicon-32.png");
  setThemeColor(colors.background);
});

van.add(document.getElementById("app"), App());

if (IS_PREVIEW) {
  document.documentElement.classList.add("is-preview");
  // La vista previa recibe el borrador desde el admin en vez de pedirlo al API.
  previewChannel.onSite(siteStore.set);
  // Ctrl + rueda dentro de la vista previa ajusta su propio zoom, no el del navegador.
  window.addEventListener(
    "wheel",
    (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      previewChannel.requestZoom(event.deltaY < 0 ? 1 : -1);
    },
    { passive: false },
  );
  metaStore.load().finally(previewChannel.announceReady);
} else {
  siteStore.load();
  linkManifest("site");
  registerServiceWorker();
  // Si el cliente pidió que lo recordáramos, su tarjeta y sus citas aparecen sin volver a preguntar.
  restore();
}
