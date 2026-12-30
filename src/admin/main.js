import van from "vanjs-core";
import "../styles/admin.css";
import { setFavicon } from "../core/favicon.js";
import { linkManifest, registerServiceWorker } from "../core/pwa.js";
import { adminStore } from "./adminStore.js";
import EditorView from "./views/EditorView.js";
import LoginView from "./views/LoginView.js";
import { isolate } from "../site/components/isolate.js";

const { div } = van.tags;

// Solo cambia entre acceso y editor cuando cambia la sesión (ver isolate: el editor lee muchos estados al armarse).
van.add(
  document.getElementById("app"),
  isolate(
    () => Boolean(adminStore.token.val),
    (signedIn) => (signedIn ? EditorView() : LoginView()),
    "",
  ),
);

// El admin también muestra el ícono (o el logo) del negocio en la pestaña.
van.derive(() => {
  const business = adminStore.draft.val?.business;
  setFavicon(business?.iconUrl || business?.logoUrl || "/icons/favicon-32.png");
});

// El panel también se puede instalar como app («app de agenda» del dueño).
linkManifest("admin");
registerServiceWorker();

window.addEventListener("beforeunload", (event) => {
  if (adminStore.isDirty.val) event.preventDefault();
});
