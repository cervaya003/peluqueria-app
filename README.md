# Barbería · App

Frontend de la **app de reservas para barberías y salones**: el **sitio público** (instalable como app en el
celular) donde los clientes conocen el lugar, ven servicios y trabajos, reservan su cita y consultan su
tarjeta de lealtad; y el **panel de administración** donde el dueño controla todo el contenido y el diseño,
lleva la agenda y sus clientes.

Misma base que PedidoListo (proyecto Cake). El API vive en **peluqueria-api**.

---

## Características

**Sitio público (diseño de Stitch «Atelier Brutal»)**
- Inicio con secciones configurables: portada, «abierto ahora», contacto rápido (WhatsApp, llamar, cómo llegar),
  tarjeta de lealtad, servicios populares, equipo, galería, opiniones, pasos, invitación y ubicación.
- Servicios con buscador y filtros; detalle con fotos deslizables, qué incluye, estilos y especialistas.
- **Reserva en 3 o 4 pasos**: servicios → con quién (solo si el negocio lo activa; si no, se asigna solo) → día y hora (solo horarios libres reales,
  salta solo al primer día con espacio) → datos y confirmación. Cita confirmada con folio, Google Calendar,
  archivo de calendario para el celular, cómo llegar y WhatsApp.
- **Mi perfil**: tarjeta de sellos animada, próximas citas (cancelar / cambiar) e historial.
- Galería con filtros, comparador antes/después y visor con «Quiero este look».
- Visítanos: mapa, horario de la semana (hoy resaltado), contacto y redes.
- El cliente se registra **una sola vez** (nombre y teléfono; correo opcional) al reservar o en «Mi perfil». Sus datos quedan
  **cifrados** en su navegador (Web Crypto + IndexedDB) y puede reservar para otra persona sin cambiarlos.
- 3 plantillas (Atelier, Clásica, Noir) sobre los mismos datos.

**App instalable (PWA)**
- Manifiesto dinámico desde el API: nombre, colores e ícono del negocio.
- Service worker propio (`public/sw.js`): funciona sin conexión con lo último que se vio, carga rápida,
  aviso de «nueva versión» y nunca guarda datos personales ni del panel.
- Botón «Instalar app» propio en Android/Chrome/Edge y guía «Compartir → Agregar a inicio» en iPhone.
- El panel también se instala como «app de agenda» del dueño.

**Panel de administración**
- Al entrar se abre la **Agenda**, con **Clientes** al lado. Editar la página está en el menú (☰).
- Editor con vista previa en vivo (celular, tableta, escritorio): Servicios, Categorías, Equipo, Galería,
  Secciones, Apariencia (plantillas, 8 paletas, colores, tipografías) y Negocio (identidad, contacto,
  ubicación, horario semanal con descanso y días cerrados, reglas de reserva, lealtad, región, ícono de la app).
- Publicar con resumen de cambios o descartar.
- **Agenda**: próximas citas de la más cercana a la más lejana (10 y luego de 5 en 5 al bajar), calendario del día por estilista o vista semanal, indicadores, detalle de cita con WhatsApp,
  tarjeta de lealtad, aplicar recompensa, notas internas y cambio de estado; **nueva cita** manual.
- **Clientes**: búsqueda, filtros, ficha con nombre, sellos, canje, notas e historial.
- **Sellos**: desde la cita o la ficha se agregan, se quitan o se dan con un **QR** que cambia cada 10 segundos;
  el cliente lo escanea con su cámara (`#/sello/…`). La tarjeta pertenece al número de teléfono.

---

## Tecnologías

| Área | Tecnología |
|---|---|
| Interfaz | VanJS 1.6 |
| Empaquetado | Vite 6 (dos entradas: sitio y panel) |
| Estilos | Tailwind CSS 4 con tokens del tema en variables CSS |
| Tipografías | Google Fonts según el tema |
| PWA | Manifiesto dinámico + service worker propio |
| Cifrado local | Web Crypto (AES-GCM 256) e IndexedDB |
| Servidor estático | Nginx (Docker) o Cloudflare Pages (`public/_headers`) |

---

## Puesta en marcha

**Requisitos:** Node.js 22+, pnpm y el API en ejecución (con `pnpm dev:memory` no necesitas MongoDB Atlas).

```bash
pnpm install
cp .env.example .env     # VITE_API_URL=http://127.0.0.1:3000/api/v1
pnpm dev                 # sitio: http://localhost:5173 · panel: http://localhost:5173/admin.html
```

| Comando | Uso |
|---|---|
| `pnpm dev` | Desarrollo (el service worker se desactiva para no estorbar) |
| `pnpm build` | Compila a `dist/` |
| `pnpm preview` | Sirve `dist/` en http://localhost:4173 (aquí sí funciona la PWA) |

> Para probar la instalación en el celular, la app debe servirse por **HTTPS** (o `localhost`).

---

## Estructura

```
src/
├── core/        apiClient · siteStore · theme · time (zona del negocio) · format · pwa · image…
├── site/
│   ├── App.js · main.js · router.js (rutas con #/…)
│   ├── layout/Shell.js        barra superior, barra inferior con botón «Reservar», pie
│   ├── sections/              secciones del inicio
│   ├── pages/                 servicios, detalle, galería, visítanos
│   ├── booking/               asistente de reserva y confirmación
│   ├── profile/               mi perfil, tarjeta, datos cifrados
│   ├── components/            tarjetas de servicio, tarjeta de lealtad, piezas comunes
│   └── pwa/InstallSheet.js    instalar app y aviso de versión nueva
├── admin/
│   ├── panels/                Servicios, Categorías, Equipo, Galería, Secciones, Apariencia, Negocio
│   ├── views/                 Editor, Vista previa, Agenda, Nueva cita, Clientes, Login
│   ├── components/            SchemaForm (formularios declarativos), ScheduleEditor, imágenes…
│   ├── schemas.js             qué se edita en cada panel
│   └── agendaStore.js         agenda y clientes
└── styles/      site.css · admin.css
public/sw.js · public/icons/
```

---

## Despliegue

```bash
docker build --build-arg VITE_API_URL=https://api.tudominio.com/api/v1 -t peluqueria-app .
docker run -p 8080:8080 peluqueria-app
```

O sube `dist/` a Cloudflare Pages (incluye `public/_headers` con las cabeceras de seguridad y del service worker).
