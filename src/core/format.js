const FALLBACK_REGION = { locale: "es-MX", currency: "MXN" };
const formatters = new Map();

function getFormatter({ locale, currency }, decimals) {
  const key = `${locale}|${currency}|${decimals}`;
  if (!formatters.has(key)) {
    try {
      formatters.set(
        key,
        new Intl.NumberFormat(locale, { style: "currency", currency, ...(decimals === 0 ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}) }),
      );
    } catch {
      return getFormatter(FALLBACK_REGION, decimals);
    }
  }
  return formatters.get(key);
}

/** "$280" (sin centavos si es entero) o "Desde $1,450". */
export function formatPrice(business, value, from = false) {
  const price = getFormatter(business, Number.isInteger(value) ? 0 : 2).format(value);
  return from ? `Desde ${price}` : price;
}

const DEFAULT_CONTACT_MESSAGE = "Hola, tengo una pregunta.";

/** Enlace de WhatsApp. Null si el negocio no tiene WhatsApp. */
export const whatsappLink = (business, message = DEFAULT_CONTACT_MESSAGE) =>
  business.whatsapp ? `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(message)}` : null;

/** Teléfono para llamar: el del negocio o, si no hay, el WhatsApp. */
export const callLink = (business) => {
  const phone = (business.phone || business.whatsapp || "").replace(/[^\d+]/g, "");
  if (!phone) return null;
  return `tel:${phone.startsWith("+") ? phone : `+${phone}`}`;
};

/** Cómo llegar: el enlace de Google Maps que puso el negocio o una búsqueda con su dirección. */
export const mapsLink = (business) => {
  if (/^https?:\/\//.test(business.mapsUrl ?? "")) return business.mapsUrl;
  return business.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}` : null;
};

/** Mapa embebido (sin API key) de la dirección del negocio. */
export const mapsEmbed = (business) => (business.address ? `https://maps.google.com/maps?q=${encodeURIComponent(business.address)}&z=16&output=embed` : null);

/** Iniciales para avatares sin foto. */
export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
