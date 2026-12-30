// Rutas del sitio con el hash (#/servicios, #/servicio/fade…): funcionan en cualquier hosting estático,
// en la app instalada y dentro de la vista previa del admin, sin configurar el servidor.
import van from "vanjs-core";

const ROUTES = {
  "": "home",
  servicios: "services",
  servicio: "service",
  galeria: "gallery",
  reservar: "booking",
  perfil: "profile",
  visitanos: "visit",
  sello: "stamp",
};

function parse() {
  const [first = "", second = ""] = location.hash.replace(/^#\/?/, "").split("/");
  const name = ROUTES[decodeURIComponent(first)] ?? "home";
  return { name, param: decodeURIComponent(second) };
}

export const route = van.state(parse());

window.addEventListener("hashchange", () => {
  route.val = parse();
  window.scrollTo({ top: 0, behavior: "instant" });
});

export const href = (path) => `#${path}`;

export function navigate(path) {
  if (location.hash === `#${path}`) return;
  location.hash = path;
}

export const back = () => (history.length > 1 ? history.back() : navigate("/"));
