# Radar musical

Web instalable para PC y celular. Todos los días busca estrenos, posiciones y reproducciones, y arma sus propios listados. No lee playlists.

## Ponerla a andar gratis en GitHub

1. Creá un repositorio **público** en GitHub y subí todo el contenido de esta carpeta, incluida `.github`. Con cuenta gratis, GitHub Pages necesita que sea público.
2. En **Settings > Pages**, en **Source** elegí "GitHub Actions".
3. En **Actions**, abrí "Actualizar el radar" y tocá "Run workflow". La primera vez tarda más, porque busca a cada artista.
4. Entrá a `https://TU-USUARIO.github.io/TU-REPO/`. En el celular, usá "Agregar a pantalla de inicio".

Después corre sola a las 07:17 y a las 18:17 de Argentina. GitHub puede demorarla.

## Probarla en tu PC

Con Node 22 o más nuevo:

```
npm test
npm run actualizar
npm run ver
```

Abrí `http://localhost:8080`. `npm run actualizar` muestra una línea OK o FALLA por fuente. Si una falla, las demás siguen.

## Cambiar a quién sigue

Editá `config/artistas.json`. Cada artista va bajo su género y su zona: `cba`, `ar` o `int`. Revisá la lista de Córdoba, que es una propuesta inicial.

## YouTube (opcional)

Creá una clave gratis de "YouTube Data API v3" en Google Cloud y guardala en **Settings > Secrets and variables > Actions** con el nombre `YOUTUBE_API_KEY`. No la escribas en ningún archivo.

## Cómo decide

- **Novedades:** agrupa lo que salió por día, semana (lunes a domingo), mes y año, y avisa qué se sumó desde tu última visita en ese dispositivo.
- **Ajustes:** servicios de música, apariencia, pantalla inicial y código QR para abrirla en el celular. En GitHub no hay cuenta: las listas se pasan con "Pasar mis datos".
- **DJ:** `docs/data/dj.json` guarda remixes, extended, mashups y enganchados con BPM. El recolector suma nuevos desde Deezer con las búsquedas de `busquedasDJ`, en `config/config.json`.
- **Fechas:** `datos/fechas.json`. Las marcadas `aprox` son años cargados a mano; el recolector intenta reemplazarlas por la fecha exacta de iTunes.
- **Lanzamientos:** fecha de lanzamiento de los últimos 30 años. Se cambia con `aniosDeLanzamientos` en `config/config.json`.
- **Reproducciones:** las del último día y el total acumulado mientras el tema estuvo en el ranking de Spotify de esa zona. Fuera de ese ranking no hay dato.
- **Ranking:** cada posición vale `100 × (1 − ln(puesto) / ln(tamaño + 1))`. Se promedia entre las plataformas de la zona; donde el tema no figura, suma 0.
- **Vuelven:** canciones de 10 años o más. "Volvió" exige 63 días guardados: compara los últimos 7 con los 56 anteriores.

## Tops, premios y tonalidad

- **Billboard:** `recolector/listas.mjs` lee cada día el archivo público `utdata/rwd-billboard-data` y escribe `docs/data/listas.json`. El top de cada año es una cuenta propia (100 / (puesto + 4) por semana, de fines de noviembre a fines de noviembre), no la lista oficial.
- **Premios:** `datos/premios.txt`, un año por renglón. Para sumar una entrega, agregá el renglón con el ganador primero, o con `?` después del año si todavía no se entregó.
- **Tonalidad:** `docs/data/tonos.json` completa las que faltan con archivos públicos. `docs/tono.js` calcula en el dispositivo las que nadie midió, con la muestra de iTunes.
- **BPM y tonalidad que faltan:** `recolector/medir.mjs` escucha la muestra de 30 segundos (iTunes o Deezer) y guarda los números en `docs/data/medidas.json`. Necesita `ffmpeg`: en GitHub lo instala solo.
- **Electrónica:** `docs/data/electronica.json` tiene los artistas de cada subgénero. Para sumar uno, agregá `["Nombre",0]`: el número se completa solo. Con un tercer valor `1` se marca como argentino.
- **Actualizaciones:** al cambiar la página, subí el número en `docs/version.json` y en `VERSION` de `docs/actualizar.js` (tienen que coincidir): todos ven el aviso “Hay una versión nueva”. El programa de Windows avisa solo cuando GitHub publica otro ejecutable.
- **Pantalla:** se arma entera en JavaScript (`docs/interfaz.js`, `docs/rueda.js`, `docs/app.js`).

## El motor

Agentes automáticos (`recolector/motor.mjs`), cada uno con una tarea: estrenos, rankings, catálogo, fechas, BPM y tonalidad, perfil, electrónica, Billboard, versiones para DJ, países y avisos. La corrida completa va dos veces por día (`diario.yml`) y la vuelta corta cada 2 horas (`motor.yml`). No usan inteligencia artificial paga. Lo que hizo cada uno queda en `docs/data/motor.json` y se ve en la app, en "El motor y las fuentes".

- **Fechas:** `recolector/fechas.mjs` compara iTunes con MusicBrainz y, si no coinciden, con Deezer. Las verificadas a mano están en `docs/data/fechas.json`.
- **Avisos al celular:** en Supabase, pegá `supabase/avisos.sql` en SQL Editor. Después, en GitHub, guardá la llave secreta de Supabase en **Settings > Secrets and variables > Actions** con el nombre `SUPABASE_SECRETA`. No la escribas en ningún archivo.

## Apps para App Store y Google Play

La carpeta `movil/` arma las dos apps con Capacitor a partir de la misma página. `movil.yml` (en Actions, “Crear las apps de Android y iPhone”) genera un APK para probar en un celular Android y comprueba que la de iPhone compile. Con los secretos `ANDROID_LLAVE` (el archivo `.jks` en base64, con alias `radar`) y `ANDROID_CLAVE`, arma también el paquete firmado para Google Play. Los proyectos de Android y iPhone no se guardan: se generan cada vez con `npm run armar`.

- El identificador es `io.github.ricchard455.radarmusical`. Después de publicar no se puede cambiar.
- En Supabase, corré `supabase/borrar.sql`: las dos tiendas exigen poder borrar la cuenta desde la app.
- La política de privacidad es `docs/privacidad.html`.

## Límites

- `docs/data/radar.json` trae datos reales del 23/12/2026, leídos una vez. La primera actualización los reemplaza.
- El recolector se probó con respuestas de ejemplo, no contra los servicios reales.
- No hay un ranking público de la provincia de Córdoba: esa vista muestra artistas cordobeses según su posición nacional.
- Las reproducciones de Spotify se leen de kworb.net, un sitio de terceros. Revisá sus términos; se apaga con `"kworb": false` en `config/config.json`.
- Shazam aparece solo en los datos iniciales: no encontré una dirección confirmada para leerlo de forma automática.

El código QR se dibuja con [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase (licencia MIT).

## Combinar, mashups e historias (desde la 1.9.0)

En DJ, pestaña Combinar. “Frases” compara las letras en el dispositivo (LRCLIB, de a una y con pausa) y no las guarda. `docs/mezclar.js` tiene las cuentas: qué canción va encima de otra, las historias (`ARCOS`), las familias de palabras y la lectura de lo que se escribe en el buscador. `docs/data/palabras.json` guarda hasta 12 palabras sueltas por canción, nunca la letra; el recolector lo completa de a unas 500 canciones por vuelta.
