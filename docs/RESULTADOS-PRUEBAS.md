# Resultados de las pruebas e2e (Playwright)

- **Fecha:** 2026-12-10
- **Entorno:** Supabase local (CLI 3.6.0, Docker) y `next build && next start` (Next.js 16.5.1), con Google Chrome del sistema en modo headless.
- **Proyectos:** `movil` (Pixel 7, 412×839, táctil) y `escritorio` (1366×860).
- **Resultado:** 20/20 en verde. La suite completa pasó tres veces seguidas antes de esta ejecución final, sin reintentos (`retries: 0`).

| # | Recorrido | Qué se comprueba |
|---|---|---|
| 1 | Carta sin sesión y salto de categoría | Sin cookies; el clic en la categoría desplaza a su sección y la marca; al desplazarse a mano se marca la sección visible; no aparecen ocultos, borradores ni categorías sin platos publicados; la API pública tampoco los devuelve |
| 2 | Cuadrícula ↔ franjas | Se cambia desde el panel y la carta lo refleja al recargar. El QR se descarga y **se decodifica** (jsQR) antes y después, y siempre apunta a la misma URL |
| 3 | Panel giratorio | El panel derecho gira sin abrir el reel ni diálogos; el medio no se mueve y el scroll se mantiene; el reverso separa alérgenos, etiquetas y nutrición (con base «por ración»); «Volver» restaura. La foto abre la ampliación y el vídeo abre el reel por separado. Sin alérgenos declarados → «Consulta al personal del restaurante». Con `prefers-reduced-motion` → `transform: none` |
| 4 | Reel | Abre en el vídeo pulsado, con nombre, categoría y precio; secuencia = publicados con vídeo en orden de carta; ≤2 `<video>` montados; el activo se reproduce en silencio; «Vídeo siguiente» pasa de «De la brasa» a «Postres» y el anterior queda en pausa; flecha arriba con teclado; al cerrar, el foco vuelve al plato de origen y el scroll a la misma posición |
| 5 | Crear, publicar y ocultar | Validaciones (publicar sin medio, formato no admitido); subida real de MP4 y portada a Storage; publicado → visible en carta, reel y API, y el medio se puede firmar con anon; oculto → desaparece de carta, reel, API y RPC, y Storage deniega firmar el vídeo; se vuelve a publicar desde la lista |
| 6 | Aislamiento entre restaurantes | Con la sesión de A: 404 en el panel, el plato y el QR de B; con peticiones directas a PostgREST y Storage: 0 filas leídas o modificadas, inserciones en B rechazadas, mover un plato a una categoría de B rechazado, autoasignarse a B rechazado, leer, listar o subir a la carpeta de B rechazado; los datos de B quedan intactos |
| 7 | Administrador general | Un admin de restaurante recibe 404 en `/superadmin`; el propietario crea el restaurante e invita a un email nuevo; el invitado acepta el enlace, crea su contraseña, crea una categoría y publica un plato con foto; al desactivar la carta → 404 en la carta, la API y la RPC, y Storage deniega el medio; el admin no puede reactivarla; al reactivar vuelve en la misma URL; revocar quita el acceso |
| + | Landing | Validación del formulario; la solicitud se guarda de verdad en `demo_requests`; «Ver carta de ejemplo» y «Acceso restaurantes» |

## Salida

```
  ✓   1 [movil] › e2e/01-carta-publica.spec.ts:4:3 › 1. Carta pública sin sesión › abre la carta por su URL y salta entre categorías (2.5s)
  ✓   2 [movil] › e2e/01-carta-publica.spec.ts:36:3 › 1. Carta pública sin sesión › la API pública solo devuelve platos publicados (103ms)
  ✓   3 [movil] › e2e/02-formato-y-qr.spec.ts:4:1 › 2. Cambiar cuadrícula ↔ franjas en el panel conserva URL y QR (3.9s)
  ✓   4 [movil] › e2e/03-panel-giratorio.spec.ts:4:3 › 3. Franjas: panel giratorio independiente del medio › gira y restaura el panel sin abrir el reel; el medio funciona aparte (2.0s)
  ✓   5 [movil] › e2e/03-panel-giratorio.spec.ts:55:5 › 3. Franjas: panel giratorio independiente del medio › con movimiento reducido › cambia de panel sin rotación (556ms)
  ✓   6 [movil] › e2e/04-reels.spec.ts:3:1 › 4. Reel: abre en el vídeo pulsado, cruza de categoría y vuelve al origen (1.5s)
  ✓   7 [movil] › e2e/05-crear-publicar-ocultar.spec.ts:9:1 › 5. Crear plato con vídeo, publicarlo y ocultarlo (4.2s)
  ✓   8 [movil] › e2e/06-aislamiento.spec.ts:4:1 › 6. Un administrador no puede leer ni modificar otro restaurante (1.3s)
  ✓   9 [movil] › e2e/07-superadmin.spec.ts:5:1 › 7. El administrador general crea un restaurante, asigna admin y desactiva la carta (4.7s)
  ✓  10 [movil] › e2e/08-landing.spec.ts:4:1 › Landing: enlaces y solicitud de demo guardada de verdad (847ms)
  ✓  11 [escritorio] › e2e/01-carta-publica.spec.ts:4:3 › 1. Carta pública sin sesión › abre la carta por su URL y salta entre categorías (2.3s)
  ✓  12 [escritorio] › e2e/01-carta-publica.spec.ts:36:3 › 1. Carta pública sin sesión › la API pública solo devuelve platos publicados (52ms)
  ✓  13 [escritorio] › e2e/02-formato-y-qr.spec.ts:4:1 › 2. Cambiar cuadrícula ↔ franjas en el panel conserva URL y QR (2.8s)
  ✓  14 [escritorio] › e2e/03-panel-giratorio.spec.ts:4:3 › 3. Franjas: panel giratorio independiente del medio › gira y restaura el panel sin abrir el reel; el medio funciona aparte (2.0s)
  ✓  15 [escritorio] › e2e/03-panel-giratorio.spec.ts:55:5 › 3. Franjas: panel giratorio independiente del medio › con movimiento reducido › cambia de panel sin rotación (495ms)
  ✓  16 [escritorio] › e2e/04-reels.spec.ts:3:1 › 4. Reel: abre en el vídeo pulsado, cruza de categoría y vuelve al origen (1.5s)
  ✓  17 [escritorio] › e2e/05-crear-publicar-ocultar.spec.ts:9:1 › 5. Crear plato con vídeo, publicarlo y ocultarlo (3.9s)
  ✓  18 [escritorio] › e2e/06-aislamiento.spec.ts:4:1 › 6. Un administrador no puede leer ni modificar otro restaurante (1.2s)
  ✓  19 [escritorio] › e2e/07-superadmin.spec.ts:5:1 › 7. El administrador general crea un restaurante, asigna admin y desactiva la carta (4.9s)
  ✓  20 [escritorio] › e2e/08-landing.spec.ts:4:1 › Landing: enlaces y solicitud de demo guardada de verdad (852ms)
  20 passed (45.3s)
```

## Qué NO se ha verificado

- **Safari/iOS real ni Firefox:** solo Chromium (emulación móvil). La autorreproducción, `playsInline` y el bloqueo de autoplay en iOS no se han probado en un dispositivo.
- **El botón «Reproducir» cuando el navegador bloquea el autoplay:** el código existe, pero Chromium headless permite el autoplay silenciado y no se ha forzado el bloqueo.
- **Vídeos lentos o con error:** el estado «Cargando vídeo…» y el mensaje de error existen, pero no se han simulado red lenta ni un vídeo roto.
- **Subidas grandes** (cerca de 100 MB) ni la barra de progreso con red lenta (en local la subida es instantánea).
- **Lectores de pantalla reales** (VoiceOver o TalkBack): solo se comprobaron roles, etiquetas y foco con Playwright.
- **Las webs de referencia** (biomenus.com y gourmeatsapp.com) no se pudieron inspeccionar: la red del entorno bloquea esos dominios.
- **Despliegue en Supabase cloud y hosting:** no se ha hecho.
