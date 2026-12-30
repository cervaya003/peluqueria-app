// Lo que ve el cliente al escanear el QR del negocio (#/sello/<código>): su sello se suma al abrir la página.
import van from "vanjs-core";
import { apiClient } from "../../core/apiClient.js";
import { IS_PREVIEW } from "../../core/previewChannel.js";
import LoyaltyCard from "../components/LoyaltyCard.js";
import { Container, EmptyState, Spinner } from "../components/ui.js";
import { identity, refresh } from "../profile/profileStore.js";
import { navigate } from "../router.js";

const { section, div, h1, p, button } = van.tags;

const result = van.state({ status: "idle" }); // idle | loading | done | error
// A nivel de módulo: la página puede volver a dibujarse y el código solo se debe usar una vez.
let claimed = "";

async function claim(token) {
  claimed = token;
  result.val = { status: "loading" };
  try {
    const card = await apiClient.post("/loyalty/stamp", { token });
    result.val = { status: "done", card };
    refresh();
  } catch (error) {
    result.val = { status: "error", message: error.message, canRetry: error.status === 0 };
  }
  // El código ya no sirve: se quita de la dirección para que recargar no muestre un error.
  if (!result.rawVal.canRetry && location.hash.startsWith("#/sello/")) history.replaceState(null, "", "#/sello");
}

const ProfileButton = () => button({ type: "button", class: "btn-primary w-full", onclick: () => navigate("/perfil") }, () => (identity.val ? "Ver mi tarjeta" : "Guardar mi tarjeta en este celular"));

function Done(site, { stamps, rewardsAvailable, earned }) {
  return div(
    div(
      { class: "mb-6 text-center" },
      h1({ class: "text-3xl font-extrabold" }, earned ? "¡Ganaste tu recompensa!" : "¡Sello agregado!"),
      p({ class: "mt-1 text-muted" }, "Gracias por tu visita."),
    ),
    LoyaltyCard({ business: site.business, loyalty: site.loyalty, stamps, rewards: rewardsAvailable, animateLast: true, subtitle: rewardsAvailable ? `🎁 ${site.loyalty.rewardText}. Avísanos en tu próxima visita para usarla.` : undefined }),
    div({ class: "mt-6" }, ProfileButton()),
  );
}

export default function StampPage(site, token) {
  if (token && token !== claimed && !IS_PREVIEW) claim(token);
  return section(
    { class: "pt-6" },
    Container(
      div({ class: "mx-auto max-w-md" }, () => {
        const { status, card, message, canRetry } = result.val;
        if (status === "loading") return div({ class: "grid h-64 place-items-center text-center" }, div(Spinner("size-8"), p({ class: "mt-3 text-sm text-muted" }, "Agregando tu sello…")));
        if (status === "done") return Done(site, card);
        if (status === "error") return EmptyState("clock", "No se agregó el sello", message, canRetry ? button({ type: "button", class: "btn-primary", onclick: () => claim(claimed) }, "Reintentar") : ProfileButton());
        return EmptyState("stamp", "Escanea el código en el local", "Pide tu sello al terminar tu cita y escanea el código con la cámara de tu celular.", ProfileButton());
      }),
    ),
  );
}
