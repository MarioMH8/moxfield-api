# Card Scanner POC

Pequeña web para probar un escáner de cartas híbrido en el navegador:

1. **Hash DCT** de 256 bits con el índice público de Moxfield (35 215 nombres,
   106 947 hashes, 109 118 impresiones): rápido y para todo el catálogo.
2. **OCR** de la franja del título con `tesseract.js`, comparado contra los
   35 215 nombres del índice de Moxfield.
3. **MobileNetV2** (`@tensorflow/tfjs`) como embedding del arte + similitud
   coseno sobre el catálogo demo de 40 cartas.

El modo **Híbrido** ejecuta en cascada: hash si supera el umbral; si no, OCR; y
si tampoco, MobileNet (solo si supera un umbral de confianza). La cámara se abre
con `getUserMedia`, se encuadra la carta en la guía y todo ocurre en el cliente:
no se sube ninguna imagen. El índice de Moxfield se descarga a través del proxy
de Vite (`vite.config.js`) desde `assets.moxfield.net/scanner/v3/`.

## Arrancar

```bash
cd poc/card-scanner
bun install
bun run setup   # descarga las 40 cartas de Scryfall y regenera el índice
bun run dev     # http://127.0.0.1:4173
```

`data/catalog.json` y `data/index.json` ya están generados y versionados para que
la web arranque directamente con `bun install && bun run dev`. Las imágenes
originales se descargan en `data/images/` (ignorada por git) para poder hacer
pruebas de subida y evaluación offline.

### Controles de la web

- **Activar cámara**: pide permiso (preferentemente cámara trasera) y muestra el
  vídeo con la guía de la carta. El escáner exige **2 lecturas consecutivas de la
  misma carta** antes de mostrar un resultado; cuando lo consigue, bloquea el
  resultado y se detiene hasta pulsar **Escanear otra**. Así no parpadean
  candidatos distintos en pantalla.
- **Girar ⟲ / Girar ⟳**: rota el vídeo y el recorte 90° para corregir cámaras que
  entregan la imagen girada; la orientación se recuerda en el navegador.
- **Seleccionar zona**: arrastra un recuadro sobre una carta en la vista previa
  (o haz clic para usar un recuadro centrado en ese punto). Se escanea solo esa
  zona, útil para cartas fuera de la guía o para ir carta por carta cuando hay
  varias sobre la mesa. “Escanear otra” vuelve al modo guía automático.
- **Modo**: híbrido, hash, OCR o MobileNet.
- **Probar con imagen**: carga una imagen de carta y ejecuta el mismo pipeline
  sin cámara. Al cambiar de modo se vuelve a analizar la imagen cargada.
- El panel derecho muestra la carta, el motor que respondió, la confianza, el
  tiempo y la traza de cada etapa.
- Debajo hay **métricas de sesión** (escaneos, decisiones por motor, llamadas y
  tiempos medios/máximos por etapa) y un **log de eventos** con las últimas
  lecturas. Cada evento también se emite por consola con el prefijo `[scanner]`
  y se puede descargar como JSON con “Descargar logs JSON”.

Requiere un navegador con `getUserMedia` y un contexto seguro (`localhost` vale).
La primera vez que se usa OCR o MobileNet el navegador descarga sus recursos
(`tesseract.js` y el modelo de TensorFlow Hub), así que la primera lectura tarda
más.

## Evaluación

```bash
bun run evaluate
```

Genera 5 condiciones sintéticas por carta (40 cartas × 5 = 200 frames):

| Condición   | Qué simula |
|-------------|------------|
| `clean`     | Carta perfectamente alineada en la guía |
| `tilt`      | Rotación, perspectiva y desplazamiento moderados |
| `glare`     | Reflejo diagonal y contraste reducido |
| `dim_blur`  | Poca luz, desenfoque y ruido |
| `hard`      | Mezcla de inclinación + brillo + poca luz + ruido |

El catálogo se divide en `tune` y `test` (20 cartas cada uno). El umbral de OCR
se elige con `tune` y los resultados que se reportan en `RESULTS.md` son los del
split `test` no visto durante el ajuste. El evaluador usa Bun + `sharp` + los
mismos modelos; los tiempos son CPU de esta máquina, sin contar la carga inicial
de modelos.

### Smoke test de navegador

Con `bun run dev` levantado en otra terminal:

```bash
bun run smoke
```

Abre la web en Brave/Chrome con cámara falsa, sube la imagen de Sol Ring, prueba
los tres motores y comprueba que el botón de cámara arranca sin errores de
consola. Se puede cambiar el navegador con `POC_BROWSER=/ruta/al/chrome`.

## Estructura

- `src/shared/`: hash DCT, similitud de texto, similitud coseno, regiones y
  umbrales, compartidos entre navegador y evaluador.
- `src/browser/engines.js`: motores del navegador (hash, OCR y MobileNet).
- `src/main.js`: cámara, guía, bucle de escaneo, carga de imagen y UI.
- `scripts/download-cards.mjs`: descarga el catálogo de Scryfall.
- `scripts/build-index.mjs`: precalcula hashes y embeddings.
- `scripts/frame-renderer.mjs`: renderiza los frames sintéticos con homografía.
- `scripts/evaluate.mjs`: evalúa los motores y escribe `data/evaluation.json`.
- `scripts/smoke-browser.mjs`: comprobación end-to-end con Playwright.

## Limitaciones de esta POC

- El catálogo es pequeño (40 cartas, una impresión por nombre) y sintético; no
  sustituye a una evaluación con fotos reales de cámara y cartas repetidas.
- La detección de contorno/perspectiva de la carta queda fuera: la POC asume que
  la carta está encuadrada en la guía. El hash DCT es sensible a que la carta no
  llene el encuadre, por lo que en `tilt`/`hard` rinde peor que en producción
  Moxfield, donde el worker detecta el cuadrilátero y lo endereza antes de hashear.
- OCR usa una sola franja de título con Tesseract.js; se podría mejorar con
  recortes múltiples, PSM o un detector/ocr entrenado.
- MobileNet es un embedding genérico de ImageNet sin fine-tuning; no distingue
  impresiones con el mismo arte y confunde algunas cartas oscuras con poca luz.
- La identificación de impresión exacta (mismo nombre, distinto set/arte) no se
  evalúa todavía en esta POC.

Ver `RESULTS.md` para la comparativa y conclusiones.
