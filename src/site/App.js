import van from "vanjs-core";
import Shell from "./layout/Shell.js";
import { SECTION_COMPONENTS } from "./sections/index.js";
import ServicesPage from "./pages/ServicesPage.js";
import ServiceDetailPage from "./pages/ServiceDetailPage.js";
import GalleryPage, { GalleryViewer } from "./pages/GalleryPage.js";
import VisitPage from "./pages/VisitPage.js";
import StampPage from "./pages/StampPage.js";
import BookingPage from "./booking/BookingPage.js";
import ProfilePage from "./profile/ProfilePage.js";
import { InstallSheet, UpdateToast } from "./pwa/InstallSheet.js";
import { isolate } from "./components/isolate.js";
import { getEnabledSections } from "../core/siteSelectors.js";
import { siteStore } from "../core/siteStore.js";
import { route } from "./router.js";
import { observeReveals } from "./reveal.js";

const { div, h1, p, button } = van.tags;

const Loader = () =>
  div({ class: "grid min-h-dvh place-items-center" }, div({ class: "size-8 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground" }));

const Unavailable = () =>
  div(
    { class: "grid min-h-dvh place-items-center px-6 text-center" },
    div(
      h1({ class: "text-3xl font-bold text-foreground" }, "Volvemos en un momento"),
      p({ class: "mt-3 text-muted" }, "No pudimos cargar la página. Revisa tu conexión e inténtalo de nuevo."),
      button({ type: "button", class: "btn-primary mt-6", onclick: () => location.reload() }, "Reintentar"),
    ),
  );

function HomePage(site) {
  return div(
    { class: "pb-4" },
    getEnabledSections(site).map((section, index) => {
      const element = SECTION_COMPONENTS[section.type]?.({ section, site }) ?? null;
      if (element && index > 1 && !element.querySelector("[data-reveal], [data-reveal-stagger]")) element.setAttribute("data-reveal", "");
      return element;
    }),
  );
}

const PAGES = {
  home: (site) => HomePage(site),
  services: (site) => ServicesPage(site),
  service: (site, param) => ServiceDetailPage(site, param),
  gallery: (site) => GalleryPage(site),
  booking: (site) => BookingPage(site),
  profile: (site) => ProfilePage(site),
  visit: (site) => VisitPage(site),
  stamp: (site, param) => StampPage(site, param),
};

// El asistente de reserva y el detalle tienen su propia barra de acción: sin pie de página ni menú inferior.
const FOCUSED_PAGES = new Set(["booking", "service"]);

function renderPage({ site, current }) {
  const page = (PAGES[current.name] ?? PAGES.home)(site, current.param);
  observeReveals();
  return Shell(site, page, { focused: FOCUSED_PAGES.has(current.name) });
}

export default function App() {
  // Los diálogos se montan una sola vez por sitio cargado (no se redibujan al navegar).
  const overlays = isolate(
    () => siteStore.site.val,
    (site) => (site ? div(GalleryViewer(site), InstallSheet(site)) : div()),
  );
  return div(
    isolate(
      () => ({ site: siteStore.site.val, current: route.val, failed: siteStore.hasError.val }),
      ({ site, current, failed }) => (site ? renderPage({ site, current }) : failed ? Unavailable() : Loader()),
    ),
    overlays,
    UpdateToast(),
  );
}

