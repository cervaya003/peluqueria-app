// Definición declarativa de los formularios del admin. SchemaForm los dibuja.
// Las opciones (fuentes, zonas horarias, intervalos…) vienen del API para no duplicarlas aquí.
import { metaStore } from "../core/metaStore.js";

const meta = () => metaStore.get();
const fromMap = (map) => Object.entries(map).map(([value, label]) => ({ value, label: label.label ?? label }));
const fromList = (list) => list.map((value) => ({ value, label: String(value) }));
const digitsOnly = (value) => value.replace(/\D/g, "");

const TEXT_ITEM_FIELDS = (titleLabel = "Título", textLabel = "Texto", textType = "text") => [
  { key: "title", label: titleLabel, type: "text", maxLength: 80 },
  { key: "text", label: textLabel, type: textType, maxLength: 400 },
];

const minutesLabel = (minutes) => (minutes < 60 ? `${minutes} min` : minutes % 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes / 60} h`);

/** Apartados de «Negocio». `base`: dónde se guardan (business, booking, loyalty o la raíz). */
export const getBusinessGroups = (services = []) => [
  {
    title: "Identidad",
    icon: "store",
    base: "business",
    hint: "Nombre, logo e ícono. Aparecen en el sitio, en la pestaña del navegador y en la app instalada.",
    fields: [
      { key: "name", label: "Nombre del negocio", type: "text", maxLength: 80, icon: "store" },
      { key: "tagline", label: "Lema (debajo del nombre)", type: "text", icon: "sparkle", placeholder: "Studio Barbershop" },
      { key: "logoUrl", label: "Logo", type: "image", fit: "contain", hint: "PNG con fondo transparente de preferencia. Si lo dejas vacío se muestra el nombre." },
      {
        key: "iconUrl",
        label: "Ícono de la pestaña y de la app",
        type: "image",
        fit: "contain",
        hint: "Cuadrado, de 512 × 512 px. Vacío: se usa el logo. Con Cloudinary se ajusta solo al tamaño de cada celular.",
      },
      { key: "description", label: "Descripción corta", type: "textarea", hint: "Se ve en Servicios, en el pie de página y cuando compartes el enlace." },
    ],
  },
  {
    title: "Contacto",
    icon: "chat",
    base: "business",
    hint: "Cómo te contactan tus clientes. Los botones de WhatsApp, llamar y redes salen de aquí.",
    fields: [
      { key: "whatsapp", label: "WhatsApp", type: "text", icon: "chat", inputmode: "numeric", maxLength: 15, filter: digitsOnly, placeholder: "5215512345678", hint: "Código de país + número, solo dígitos (México: 521 + 10 dígitos)." },
      { key: "phone", label: "Teléfono para llamar", type: "text", icon: "phone", maxLength: 20, placeholder: "+52 55 1234 5678", hint: "Vacío: el botón «Llamar» usa el WhatsApp." },
      { key: "email", label: "Correo", type: "text", icon: "mail", inputType: "email", hint: "Si el cliente responde a su confirmación, le llega aquí." },
      { key: "instagram", label: "Instagram (URL)", type: "text", icon: "instagram", placeholder: "https://instagram.com/tu-barberia" },
      { key: "facebook", label: "Facebook (URL)", type: "text", icon: "facebook", placeholder: "https://facebook.com/tu-barberia" },
      { key: "tiktok", label: "TikTok (URL)", type: "text", icon: "tiktok", placeholder: "https://tiktok.com/@tu-barberia" },
    ],
  },
  {
    title: "Ubicación",
    icon: "pin",
    base: "business",
    hint: "Dirección para el mapa y el botón «Cómo llegar», y lo que ofreces en el local.",
    fields: [
      { key: "address", label: "Dirección", type: "text", icon: "pin", placeholder: "Colima 142, Roma Norte, CDMX" },
      { key: "mapsUrl", label: "Enlace de Google Maps (opcional)", type: "text", icon: "navigation", placeholder: "https://maps.app.goo.gl/…", hint: "En Google Maps: Compartir → Copiar vínculo. Vacío: se busca la dirección." },
      { key: "amenities", label: "Comodidades", type: "lines", hint: "Una por línea o separadas por coma. Ej.: Café de cortesía, Wi-Fi, Estacionamiento, Pago con tarjeta." },
    ],
  },
  {
    title: "Horario",
    icon: "clock",
    base: "schedule",
    hint: "Días y horas en que atiendes. Las reservas solo ofrecen horarios dentro de este horario.",
    fields: [
      { key: "days", label: "Horario semanal", type: "schedule" },
      {
        key: "closedDates",
        label: "Días cerrados (festivos, vacaciones)",
        type: "items",
        addLabel: "Agregar día cerrado",
        itemIcon: "calendar",
        newItem: { date: "", label: "" },
        itemFields: [
          { key: "date", label: "Fecha", type: "text", inputType: "date", icon: "calendar" },
          { key: "label", label: "Motivo (opcional)", type: "text", icon: "tag", maxLength: 60, placeholder: "Navidad" },
        ],
      },
    ],
  },
  {
    title: "Reservas",
    icon: "calendar",
    base: "booking",
    hint: "Cómo reservan tus clientes en línea.",
    fields: [
      { key: "enabled", label: "Aceptar reservas en línea", type: "toggle", icon: "calendar", hint: "Apagado: el botón «Reservar» manda a WhatsApp." },
      { key: "autoConfirm", label: "Confirmar las citas automáticamente", type: "toggle", icon: "circleCheck", hint: "Apagado: quedan «por confirmar» y tú las confirmas en la Agenda." },
      { key: "_chooseStaff", label: "Con quién se atiende", type: "note", text: "Si el cliente elige barbero se controla en Equipo (junto con quién recibe citas)." },
      { key: "allowAnyStaff", label: "Permitir «sin preferencia»", type: "toggle", icon: "sparkle", hint: "Solo cuando el cliente elige: agrega la opción «Sin preferencia» (el sistema reparte el trabajo)." },
      { key: "requireEmail", label: "Pedir correo obligatorio", type: "toggle", icon: "mail", hint: "Apagado: el correo es opcional; solo se piden nombre y teléfono." },
      { key: "slotMinutes", label: "Horarios cada", type: "select", icon: "clock", numeric: true, fallback: 15, options: (meta()?.slotMinutes ?? [15, 30]).map((value) => ({ value, label: `${value} minutos` })) },
      {
        key: "minNoticeMinutes",
        label: "Anticipación mínima",
        type: "select",
        icon: "clock",
        numeric: true,
        fallback: 60,
        options: [0, 15, 30, 60, 120, 180, 240, 720, 1440].map((value) => ({ value, label: value === 0 ? "Sin anticipación" : minutesLabel(value) })),
      },
      { key: "maxDaysAhead", label: "Reservar hasta con", type: "select", icon: "calendar", numeric: true, fallback: 30, options: [7, 14, 21, 30, 45, 60, 90].map((value) => ({ value, label: `${value} días de anticipación` })) },
      { key: "cancelHours", label: "El cliente puede cancelar hasta", type: "select", icon: "circleX", numeric: true, fallback: 2, options: [0, 1, 2, 3, 6, 12, 24, 48].map((value) => ({ value, label: value === 0 ? "Antes de que empiece" : `${value} h antes` })) },
      { key: "policy", label: "Políticas (se muestran al reservar y en la confirmación)", type: "textarea", maxLength: 400 },
    ],
  },
  {
    title: "Lealtad",
    icon: "stamp",
    base: "loyalty",
    hint: "Tarjeta de sellos digital. Un sello se suma solo cuando marcas la cita como «Completada» (o lo agregas a mano en Clientes).",
    fields: [
      { key: "enabled", label: "Tarjeta de lealtad activa", type: "toggle", icon: "stamp" },
      { key: "title", label: "Nombre del programa", type: "text", icon: "sparkle", maxLength: 60, placeholder: "Club Navaja" },
      { key: "stampsRequired", label: "Sellos para la recompensa", type: "select", icon: "stamp", numeric: true, fallback: 10, options: [4, 5, 6, 8, 10, 12, 15].map((value) => ({ value, label: `${value} visitas` })) },
      { key: "rewardText", label: "Recompensa", type: "text", icon: "gift", maxLength: 120, placeholder: "Tu siguiente corte es gratis" },
      {
        key: "serviceIds",
        label: "Servicios que suman sello",
        type: "multiselect",
        options: services.map((service) => ({ value: service.id, label: service.name })),
        hint: "Sin elegir ninguno: todos los servicios suman.",
      },
    ],
  },
  {
    title: "Región",
    icon: "globe",
    base: "business",
    hint: "Moneda, formato de fechas y zona horaria (las horas de las citas se calculan con ella).",
    fields: [
      { key: "timeZone", label: "Zona horaria", type: "select", icon: "clock", options: fromMap(meta().timeZones) },
      { key: "currency", label: "Moneda", type: "select", icon: "coin", options: fromList(meta().currencies) },
      { key: "locale", label: "Formato regional", type: "select", icon: "globe", options: fromList(meta().locales) },
    ],
  },
];

export const getThemeGroups = () => [
  {
    title: "Colores",
    fields: Object.entries(meta().themeColors).map(([key, label]) => ({ key: `colors.${key}`, label, type: "color" })),
  },
  {
    title: "Tipografía",
    fields: [
      { key: "fonts.heading", label: "Títulos", type: "font", sample: "Tu mejor versión empieza aquí" },
      { key: "fonts.body", label: "Textos", type: "font", sample: "Cortes de autor, color y rituales de navaja." },
    ],
  },
  {
    title: "Forma y fondo",
    fields: [
      { key: "radius", label: "Esquinas", type: "select", options: fromMap(meta().radiusOptions) },
      { key: "backgroundImageUrl", label: "Imagen de fondo", type: "image", hint: "Opcional. Usa una textura muy suave." },
    ],
  },
];

export const DEFAULT_TEMPLATE = "atelier";

const NAV = { key: "navLabel", label: "Texto en el menú", type: "text", hint: "Opcional." };
const HEADING = [
  { key: "eyebrow", label: "Etiqueta superior", type: "text" },
  { key: "title", label: "Título", type: "text" },
  { key: "text", label: "Descripción", type: "textarea" },
];

// Cada plantilla lee algunos campos. `only` lista las plantillas que usan el campo (sin `only`, lo usan todas).
const forTemplate = (fields, template) => {
  const current = template || DEFAULT_TEMPLATE;
  return fields.filter((field) => !field.only || field.only.includes(current)).map(({ only, ...field }) => field);
};

export const getSectionFields = (type, template) => {
  const fields = {
    hero: [
      { key: "eyebrow", label: "Etiqueta superior", type: "text" },
      { key: "title", label: "Título", type: "textarea" },
      { key: "highlight", label: "Palabras resaltadas", type: "text", hint: "Se muestran con el color de los botones al final del título." },
      { key: "text", label: "Descripción", type: "textarea" },
      { key: "ctaLabel", label: "Botón principal (reservar)", type: "text", hint: "Vacío: sin botón." },
      { key: "secondaryLabel", label: "Botón secundario (servicios)", type: "text", hint: "Vacío: sin botón." },
      { key: "imageUrl", label: "Foto de portada", type: "image" },
      { key: "showStatus", label: "Mostrar «Abierto ahora / Cerrado»", type: "toggle", only: ["atelier", "classic"] },
      { key: "badgeTitle", label: "Distintivo: título", type: "text", only: ["classic"] },
      { key: "badgeText", label: "Distintivo: texto", type: "text", only: ["classic"] },
    ],
    quickContact: [
      { key: "showWhatsapp", label: "Botón WhatsApp", type: "toggle", icon: "chat" },
      { key: "showCall", label: "Botón Llamar", type: "toggle", icon: "call" },
      { key: "showDirections", label: "Botón Cómo llegar", type: "toggle", icon: "navigation" },
    ],
    loyalty: [
      { key: "title", label: "Título", type: "text", hint: "Vacío: «10 visitas = tu corte gratis» (o los sellos del cliente si ya entró)." },
      { key: "text", label: "Texto", type: "textarea" },
      { key: "ctaLabel", label: "Texto del enlace", type: "text" },
    ],
    services: [
      NAV,
      ...HEADING,
      { key: "ctaLabel", label: "Enlace «ver todo»", type: "text" },
      { key: "onlyFeatured", label: "Mostrar solo los destacados", type: "toggle", hint: "Marca servicios como destacados con la estrella en Servicios." },
      { key: "cardStyle", label: "Estilo de tarjeta", type: "select", options: fromMap(meta().serviceCardStyles), hint: "También se usa en la página de Servicios." },
      { key: "columns", label: "Columnas en escritorio (mosaico)", type: "select", numeric: true, options: fromList(meta().desktopColumns) },
    ],
    team: [NAV, ...HEADING],
    gallery: [NAV, ...HEADING, { key: "ctaLabel", label: "Enlace «ver galería»", type: "text" }, { key: "limit", label: "Fotos en el inicio", type: "select", numeric: true, options: fromList([2, 4, 6, 8]) }],
    testimonials: [
      ...HEADING,
      { key: "items", label: "Opiniones", type: "items", addLabel: "Agregar opinión", itemIcon: "quote", newItem: { title: "", text: "" }, itemFields: TEXT_ITEM_FIELDS("Nombre del cliente", "Opinión", "textarea") },
    ],
    steps: [
      { key: "eyebrow", label: "Etiqueta superior", type: "text" },
      { key: "title", label: "Título", type: "text" },
      { key: "ctaLabel", label: "Texto del botón", type: "text", hint: "Vacío oculta el botón." },
      { key: "items", label: "Pasos", type: "items", addLabel: "Agregar paso", newItem: { title: "", text: "" }, itemFields: TEXT_ITEM_FIELDS("Título", "Texto", "textarea") },
    ],
    cta: [...HEADING, { key: "ctaLabel", label: "Texto del botón (abre WhatsApp)", type: "text" }],
    visit: [NAV, ...HEADING, { key: "showMap", label: "Mostrar mapa", type: "toggle" }, { key: "imageUrl", label: "Foto del local", type: "image", hint: "Se ve en la página «Visítanos»." }],
  };
  return forTemplate(fields[type] ?? [], template);
};

const durationOptions = () => {
  const list = [];
  for (let minutes = 10; minutes <= 300; minutes += minutes < 60 ? 5 : 15) list.push({ value: minutes, label: minutesLabel(minutes) });
  return list;
};

export const getServiceFields = (categories, staff) => [
  { key: "name", label: "Nombre", type: "text", maxLength: 100 },
  { key: "categoryId", label: "Categoría", type: "select", options: categories.map((category) => ({ value: category.id, label: category.name })) },
  { key: "price", label: "Precio", type: "number", min: 0 },
  { key: "priceFrom", label: "Precio «desde»", type: "toggle", hint: "Para servicios cuyo precio final depende del largo o del volumen del cabello." },
  { key: "durationMin", label: "Duración", type: "select", icon: "clock", numeric: true, fallback: 30, options: durationOptions(), hint: "Con esto se calculan los horarios libres." },
  { key: "imageUrl", label: "Fotos", type: "gallery" },
  { key: "description", label: "Descripción", type: "textarea" },
  { key: "badge", label: "Etiqueta", type: "text", maxLength: 30, placeholder: "Más pedido, Nuevo, Combo…" },
  {
    key: "staffIds",
    label: "Quién lo realiza",
    type: "multiselect",
    options: staff.map((member) => ({ value: member.id, label: member.name })),
    hint: "Sin elegir a nadie: todo el equipo que acepta citas.",
  },
  { key: "includes", label: "¿Qué incluye?", type: "items", addLabel: "Agregar paso", itemIcon: "circleCheck", newItem: { title: "", text: "" }, itemFields: TEXT_ITEM_FIELDS("Paso", "Detalle") },
  {
    key: "styles",
    label: "Estilos de referencia",
    type: "items",
    addLabel: "Agregar estilo",
    itemIcon: "image",
    newItem: { name: "", text: "", imageUrl: "", badge: "" },
    itemFields: [
      { key: "name", label: "Nombre", type: "text", maxLength: 60, placeholder: "Low Fade" },
      { key: "text", label: "Descripción", type: "text", maxLength: 120, placeholder: "Por encima de la oreja" },
      { key: "badge", label: "Etiqueta", type: "text", maxLength: 30, placeholder: "Popular" },
      { key: "imageUrl", label: "Foto", type: "image" },
    ],
  },
];

export const getStaffFields = (services) => [
  { key: "name", label: "Nombre", type: "text", maxLength: 80 },
  { key: "role", label: "Puesto", type: "text", maxLength: 60, placeholder: "Barbero master, Colorista…" },
  { key: "badge", label: "Distintivo", type: "text", maxLength: 30, placeholder: "Master" },
  { key: "photoUrl", label: "Foto", type: "image", hint: "Retrato cuadrado de preferencia." },
  { key: "bio", label: "Biografía corta", type: "textarea", maxLength: 400 },
  { key: "instagram", label: "Instagram (URL)", type: "text", icon: "instagram" },
  { key: "bookable", label: "Acepta citas en línea", type: "toggle", icon: "calendar", hint: "Apagado: no se le asignan citas desde la página (tú sí puedes agendarle en la Agenda)." },
  {
    key: "days",
    label: "Días que trabaja",
    type: "multiselect",
    numeric: true,
    options: (meta()?.weekdays ?? []).map((label, value) => ({ value, label })).slice(1).concat({ value: 0, label: "Domingo" }),
    hint: "Sin elegir ninguno: todos los días que abre el negocio.",
  },
  { key: "from", label: "Entrada (opcional)", type: "text", inputType: "time", icon: "clock", hint: "Vacío: la hora de apertura del negocio." },
  { key: "to", label: "Salida (opcional)", type: "text", inputType: "time", icon: "clock", hint: "Vacío: la hora de cierre del negocio." },
  { key: "_services", label: "Servicios", type: "note", text: services.length ? "Qué servicios realiza cada quien se elige en cada servicio («Quién lo realiza»)." : "" },
];

export const getGalleryFields = (services, staff) => [
  { key: "imageUrl", label: "Foto (después)", type: "image" },
  { key: "beforeUrl", label: "Foto «antes» (opcional)", type: "image", hint: "Con foto «antes» se muestra el comparador deslizable." },
  { key: "title", label: "Título", type: "text", maxLength: 80, placeholder: "Skin Fade" },
  { key: "tag", label: "Etiqueta (filtro)", type: "text", maxLength: 40, placeholder: "Caballero, Dama, Color…", hint: "Las etiquetas forman los filtros de la galería." },
  { key: "caption", label: "Descripción", type: "text", maxLength: 200 },
  { key: "staffId", label: "Quién lo hizo", type: "select", options: [{ value: "", label: "—" }, ...staff.map((member) => ({ value: member.id, label: member.name }))] },
  { key: "serviceId", label: "Servicio (botón «Quiero este look»)", type: "select", options: [{ value: "", label: "—" }, ...services.map((service) => ({ value: service.id, label: service.name }))] },
  { key: "featured", label: "Destacada (sale primero en el inicio)", type: "toggle", icon: "star" },
];
