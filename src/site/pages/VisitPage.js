// «Visítanos»: mapa, dirección, horario de la semana, contacto y fotos del lugar.
import van from "vanjs-core";
import { getSectionProps } from "../../core/siteSelectors.js";
import { VisitBlock } from "../sections/index.js";
import { Container, OpenStatusChip, Photo } from "../components/ui.js";

const { section, div, p, h1 } = van.tags;

export default function VisitPage(site) {
  const props = getSectionProps(site, "visit") ?? {};
  const photos = site.gallery.filter((item) => !item.beforeUrl).slice(0, 3);
  return section(
    { class: "pt-4" },
    Container(
      p({ class: "kicker text-accent" }, props.eyebrow || "Encuéntranos"),
      h1({ class: "mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl" }, props.title || "Visítanos"),
      div({ class: "mt-3" }, OpenStatusChip(site)),
      props.text ? p({ class: "mt-3 max-w-2xl text-sm text-muted" }, props.text) : null,
      div({ class: "mt-6" }, VisitBlock(site, props)),
      props.imageUrl || photos.length
        ? div(
            { class: "mt-6 grid grid-cols-3 gap-3" },
            props.imageUrl ? div({ class: "col-span-3 aspect-[16/7] overflow-hidden rounded-card" }, Photo(props.imageUrl, { alt: site.business.name, className: "size-full" })) : null,
            photos.map((item) => div({ class: "aspect-square overflow-hidden rounded-card" }, Photo(item.imageUrl, { alt: item.title, className: "size-full", sizes: "33vw", widths: [320, 640] }))),
          )
        : null,
    ),
  );
}
