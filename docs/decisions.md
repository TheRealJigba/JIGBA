# Registro de decisiones

| Fecha | Decisión | Estado |
| --- | --- | --- |
| 18/12/2026 | Dirección visual A "Late Session" (propuesta, no identidad oficial) | Aprobada; tipografía de títulos cambiada a Archivo pesada y expandida por pedido del productor |
| 18/12/2026 | Stack: Next.js + TypeScript en Vercel, Supabase (Postgres, Auth), Cloudflare R2 para audio | Aprobada |
| 18/12/2026 | Lanzamiento con consulta + pago manual; checkout online se decide en Fase 4 con contador | Aprobada |
| 18/12/2026 | Precio "From USD X" configurable por beat, con opción "Inquire" | Aprobada |
| 18/12/2026 | Previews completos, MP3 128 kbps. Voice tag: **sin tag por ahora** (cambio pedido por el productor el mismo día) | Aprobada |
| 18/12/2026 | Studio usable sin cuenta (guardado local); cuenta para sincronizar | Aprobada |
| 18/12/2026 | Tope de costo recurrente: USD 50/mes | Aprobada |
| 18/12/2026 | Web pública en inglés; trabajo interno en español | Del brief |

## Notas técnicas de Fase 0

- Next.js 16.5 con Cache Components activado (valor por defecto del scaffold).
- Audio de muestra sintetizado con un script (no incluido en el repo); BPM real del archivo de muestra, sin key.
- Sitio con `robots: noindex` mientras sea prototipo.

## Catálogo inicial (18/12/2026)

- 12 beats cargados como datos estáticos en `src/lib/catalog.ts` hasta que exista el admin (Fase 1).
- Masters WAV: solo en los archivos privados del proyecto; nunca en el repo ni públicos (`*.wav` en `.gitignore`).
- BPM y key detectados automáticamente con librosa a pedido del productor; pendientes de confirmación. Key solo donde la detección superó claramente a la segunda opción.
- Línea (Luxury / Soulful) propuesta a partir de los nombres; pendiente de confirmación.
- Todos los beats "available": ninguno tiene venta confirmada en el brief.
- Portadas temporales generadas del waveform de cada beat (`src/components/Cover.tsx`).
- Derechos (declaración del productor): todo aclarado; librerías propias y sonidos de Suno con licencia comercial paga.

## Fase 1 — base de datos (19/12/2026)

- Supabase, proyecto `jigba` (us-east-1), plan gratis. Esquema en `supabase/migrations/`.
- Los WAV privados irán al bucket `private-masters` de Supabase Storage por ahora (R2 cuando el catálogo crezca).
- Admin por magic link (sin contraseña). Un usuario solo es admin si está en la tabla `admins`.
- Consultas ("Lock it in") se guardan en `inquiries`; solo el admin puede leerlas. Aviso por email: pendiente (Resend).
- Colecciones privadas: link `/s/<token>` de 24 caracteres; solo muestran beats publicados.
- Para compilar en un entorno con proxy: `NODE_USE_ENV_PROXY=1`.

## Subida de beats desde el admin (19/12/2026)

- `/admin/beats/new`: título, línea, BPM/key, tags y archivos. El MP3 de preview (128 kbps, sin tag) y la forma de onda se generan en el navegador a partir del WAV; también se puede subir un MP3 propio.
- Los archivos van directo del navegador a Supabase Storage con la sesión admin (las políticas de storage solo dejan escribir a admins). WAV, stems y MIDI van a `private-masters`; preview y waveform a `public-media`.
- El beat se crea como borrador y solo toma el estado elegido cuando todos los archivos subieron, así una subida a medias nunca queda pública.
- Cada beat en `/admin/beats` tiene una sección Files: agregar o reemplazar master/stems/MIDI/preview, descargar privados con un link firmado de 5 minutos, borrar.
- Límite actual: 50 MB por archivo (plan gratis de Supabase).

## Aviso por email de consultas (19/12/2026)

- Al guardarse una consulta, el servidor manda un mail con Resend (después de responder al visitante, sin demorarlo). Si falla, la consulta igual queda en `/admin`.
- Se activa con variables de entorno en Vercel: `RESEND_API_KEY`, `INQUIRY_NOTIFY_TO` y opcional `INQUIRY_NOTIFY_FROM`. Sin ellas no se manda nada.
- Mientras no haya dominio propio verificado, el remitente es `onboarding@resend.dev` y solo puede enviar al email de la cuenta de Resend.

## Fase 2: Creative Studio (19/12/2026)

- `/studio` lista los proyectos; `/studio/<id>` es el workspace. Se entra desde "Open in Studio" en cada ficha de beat. Sin cuenta.
- Todo queda en el navegador (IndexedDB): proyecto, letras (autosave) y tomas. Las tomas se escriben en bloques de ~1 s mientras se graba, así un corte no pierde lo grabado.
- La grabación usa un AudioWorklet que solo recibe el micrófono; el beat va por otra salida y nunca entra en la toma. Procesamiento del navegador apagado por defecto; cancelación de eco opcional para quien no tiene auriculares.
- Sincronía: se compensa la latencia que informa el navegador (salida + entrada) y cada toma tiene un ajuste fino de ±10 ms.
- Descargas: cada toma como WAV 24-bit, solo voz, alineada a 0:00 del beat para soltarla en un DAW; y una demo MP3 (preview + tomas activas).
- Si el beat se vende, el proyecto se conserva y muestra el aviso. Pendiente (Fase 3): sincronizar con cuenta para abrir el proyecto en otro dispositivo.

## Sincronía por forma de escuchar (21/12/2026)

- El Studio guarda un valor de retraso distinto para parlante, auriculares con cable y Bluetooth. Antes había uno solo y un valor medido con Bluetooth se aplicaba a todo.
- Prueba de parlante: el micrófono escucha clics y mide solo. Prueba de auriculares: el artista toca en cada clic.
- iOS decide la salida de audio: si se graba con el micrófono del iPhone, el sonido sale por el parlante aunque haya auriculares Bluetooth conectados.

## Fase 3: cuentas opcionales (21/12/2026)

- Cuenta opcional con link al email (misma mecánica que el admin). Todo sigue funcionando sin cuenta.
- Tablas `studio_projects`, `studio_takes`, `favorites` con RLS: cada artista ve solo lo suyo; el admin no accede al trabajo de los artistas. Bucket privado `studio-takes`, una carpeta por usuario, tope de 200 MB por artista.
- El Studio sincroniza en los dos sentidos: letras y título (gana el más nuevo), tomas (se suben una vez como WAV 16-bit mono; si se borró en otro dispositivo, se borra acá).
- Favoritos: sin cuenta quedan en el navegador; al iniciar sesión se suman a la cuenta.
- Borrar cuenta: borra archivos, proyectos, tomas, favoritos y el usuario. Las consultas enviadas quedan para JIGBA. Las cuentas admin no se pueden borrar desde la web.
- Página de privacidad en `/legal/privacy`, descripción de lo que hace la web hoy.
- Limitación actual: sin dominio y SMTP propio, Supabase solo manda mails de acceso a miembros del proyecto. Abrir cuentas al público necesita dominio + Resend como SMTP.

## Fase 4, parte 1: ventas con cobro manual (22/12/2026)

- Precio de exclusiva: USD 125 en todos los beats (precio fijo visible), igual para cualquier método de pago. Los beats nuevos arrancan en 125.
- Métodos: Western Union, Zelle, PayPal, otro. Los datos de pago nunca están en la web; JIGBA los manda por privado.
- Orden: número correlativo (desde #1001), beat, artista, contacto, monto, método, referencia interna. Se crea desde una consulta o a mano en Admin → Sales.
- Al marcar "paid": el beat pasa a vendido (no se puede pagar dos veces el mismo beat), la consulta pasa a "won" y se generan links firmados de 30 días a los archivos privados del beat (WAV, stems, MIDI). El artista recibe `/d/<token>` con sus descargas y recibo imprimible. Los links se pueden renovar.
- Se entrega WAV + stems: hay que subirlos en Beats → Files de cada beat.
- Contrato: pendiente (se redacta aparte); el recibo dice que los términos están en el acuerdo que manda JIGBA.

## Beats batch 2 (2026-12-23)

- 16 WAVs received; 3 were byte-identical copies, and two (16-08-22 and 17-04-19) are versions of the same beat. 13 published as available at USD 125; the alternate version is kept as a draft for JIGBA to decide.
- BPM, key and line are auto-detected (`metadata_estimated = true`). Keys left empty where two methods disagreed on the tonic or mode.
- Untagged 128 kbps previews and peaks ship in `public/audio` like batch 1. Masters stay out of git.
- `beats.source_filename` (internal, not granted to anon) keeps the original file name; Admin → Beats → Upload masters matches WAVs to beats by the timestamp in the name.
- Rights declaration for this batch is pending (`rights_notes`).

## Delivery agreement, stems notice, cancelling a sale (2026-12-23)

- The approved Exclusive Beat Agreement (English, plus Spanish reference translation) is stored in `public.legal_documents` (admin-only) and shown on `/d/<token>` only for paid orders, through `get_delivery_agreement`. Its text holds the producer's legal details, so it is never committed to this public repo.
- Beat title, stage name and payment method are filled in; the other fields show as blanks to complete when signing.
- With no stems on file, the delivery page says stems are sent within 24 hours of payment. Adding a private file to a sold beat refreshes the buyer's links automatically. The agreement still allows up to 7 days.
- Sales → "Cancel sale (test or refund)" cancels a paid order, puts the beat back on sale and moves the private files so links already handed out stop working.

## Diseño claro y portadas (2026-12-23)

- Dirección elegida por JIGBA: fondo claro ("B · Claro"), con el naranja `#ff5b14`, la tipografía alta y condensada (Anton) y el retrato de su propio póster. Reemplaza a "Late Session"; se borró `/design`.
- Cada beat tiene portada cuadrada y dos colores (`src/lib/covers.ts`) que tiñen su página y el reproductor. Una portada subida en Admin → Beats → Files reemplaza a la de `public/beat-covers`; los colores siguen saliendo del código.
- Los 25 beats tienen portada abstracta y vintage, mezclando cuatro técnicas que aprobó JIGBA (23/12): líneas ópticas, papel rasgado, fotocopia gastada y grabado. Cualquiera se puede reemplazar desde el admin.
- Portada elegida por JIGBA (23/12), como su afiche: logo plano, foto entera y nada encimado. La versión anterior, con el logo gastado detrás de la cabeza, no le gustó. El logo es "The Real Jigba", que JIGBA mandó y prefirió a BYJIGBA; `src/components/Logo.tsx` lo redibuja en vectores, con la alineación y el espaciado corregidos (versión 1, elegida por JIGBA).
- JIGBA mandó después una versión más cuadrada del logo (23/12), que reemplaza a la anterior. Al redibujarla se unió la barra con el pie de la E de THE, se igualó la altura de THE y JIGBA, y JIGBA bajó un poco para que se lea la L de REAL.
- `public/producer-snow.webp` es el retrato que mandó JIGBA, con el fondo blanco recortado.
- La franja negra que se desliza en la portada saca el texto de `TICKER` en `src/lib/site.ts`. Lo escribió JIGBA (23/12).
- El precio se ve solo en la página de cada beat, junto al botón de compra (JIGBA, 23/12): ni en las tarjetas, ni en el reproductor, ni en la portada.
- Special bundle (JIGBA, 23/12): con más de un beat elegido, `/bundle` manda al artista a hablar por Instagram para acordar el precio. La web nunca muestra montos ni descuentos del bundle. Los links de Instagram no llevan texto, así que el mensaje se copia para pegarlo en el chat. Si el artista deja su Instagram, la selección también queda en Admin → Inquiries, sin cambios en la base.
- "One artist per beat" se cambió por "Every beat sold once": a JIGBA le pareció que se podía entender como que cada artista puede elegir un solo beat.
- Contacto público: Instagram @therealjigba y jigba.contact@gmail.com.
- El sitio sigue con `noindex` hasta el lanzamiento.
- Reproductor con acción (JIGBA, 23/12): el "+" del reproductor suma al bundle el beat que suena, con un toque y sin entrar a su página. Con un solo beat elegido, "Get this beat" abre directo el formulario de compra de ese beat; con más de uno, "Special bundle". Tocar una portada solo reproduce o pausa el beat; a su página se llega por el nombre o por "Get this beat". Los precios siguen solo en la página del beat.

## Beats batch 3 (2026-12-28)

- 4 WAVs received without names; none matches a beat already published. Titles proposed by us, JIGBA can change them. USD 125, like the rest.
- BPM, key and line are auto-detected (`metadata_estimated = true`). Domino Spiral has no key (two methods disagreed) and its line is the least certain.
- Untagged 128 kbps previews and peaks ship in `public/audio`, covers in `public/beat-covers`. Masters stay out of git and are uploaded from Admin → Beats → Upload masters.
- Rights: JIGBA confirmed (2026-12-28) they were made like the earlier batches; recorded in `rights_notes`.
- Red Wine, 5AM in Vicecity and Gimme a Moment, uploaded by JIGBA from the admin, got covers in the same style.

## Beats batch 4 (2026-12-29)

- 5 WAVs received without names: Night Moth, Blue Heron, Last Match, Dial Tone and Koi Pond. None matches a beat already published. Titles proposed by us, JIGBA can change them. USD 125, like the rest.
- BPM, key and line are auto-detected (`metadata_estimated = true`). Night Moth, Dial Tone and Koi Pond have no key (two methods disagreed).
- Previews, peaks, covers and masters work like batch 3.
- Rights: JIGBA confirmed (2026-12-29) they were made like the earlier batches; recorded in `rights_notes`.

## Beats batch 5 (2026-12-30)

- 6 WAVs received without names: Rain Parade, Desert Postcard, Slow Balloon, Copper Snake, Teacup Storm and Skeleton Key. None matches a beat already published. Titles proposed by us, JIGBA can change them. USD 125, like the rest.
- Line given by JIGBA: Soulful / Drumless. BPM and key are auto-detected (`metadata_estimated = true`). Slow Balloon, Teacup Storm and Skeleton Key have no key (two methods disagreed).
- Previews, peaks, covers and masters work like batch 3.
- Rights: JIGBA confirmed (2026-12-30) they were made like the earlier batches; recorded in `rights_notes`.

## Beats batch 6 (2026-12-31)

- 3 WAVs received without names: Velvet Octopus, Red Bicycle and Tin Robot. None matches a beat already published. Titles proposed by us, JIGBA can change them. USD 125, like the rest.
- BPM, key and line are auto-detected (`metadata_estimated = true`). Velvet Octopus and Tin Robot have no key (two methods disagreed). Red Bicycle has the most drums of the three, so its line is the least certain.
- Previews, peaks, covers and masters work like batch 3.
- Paper Crane and Blood Orange were added after JIGBA confirmed they are their own. Blood Orange has no key (two methods disagreed).
- Rights: JIGBA confirmed (2026-12-31) that the five beats are their own. How they were made was not stated; both recorded in `rights_notes`.
