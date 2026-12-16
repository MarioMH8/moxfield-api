# Resultados de la POC

> Nota: la web en vivo usa desde la última iteración el índice público completo de
> Moxfield para hash y OCR (35 215 nombres / 106 947 hashes). La tabla siguiente
> se midió con el catálogo demo offline de 40 cartas para comparar los motores;
> se conserva como referencia de la comparativa inicial.

Evaluación offline con Bun + `sharp` + los modelos reales de la POC. Catálogo de
40 cartas únicas, 20 en `tune` y 20 en `test`; 5 condiciones por carta (200
frames). Umbrales del híbrido: hash `distancia <= 56` y `margen >= 10` (los del
worker de Moxfield); umbral de OCR `0.45`, elegido solo sobre `tune`. Tiempos en
milisegundos por frame, sin contar la carga inicial de modelos.

## Split `test` (cartas no vistas al ajustar)

| Motor | clean | tilt | glare | dim_blur | hard | Overall | Media ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Hash DCT | 100% | 35% | 100% | 100% | 30% | **73%** | 0.2 |
| OCR | 95% | 80% | 95% | 55% | 35% | **72%** | 64.6 |
| MobileNetV2 | 100% | 100% | 100% | 80% | 75% | **91%** | 293.0 |
| **Híbrido** | **100%** | **100%** | **100%** | **100%** | **75%** | **95%** | **83.0** |

## Split `tune` (referencia del ajuste)

| Motor | clean | tilt | glare | dim_blur | hard | Overall | Media ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Hash DCT | 100% | 30% | 100% | 100% | 25% | 71% | 0.2 |
| OCR | 85% | 55% | 95% | 50% | 35% | 64% | 69.5 |
| MobileNetV2 | 100% | 100% | 100% | 85% | 75% | 92% | 294.4 |
| **Híbrido** | **100%** | **100%** | **100%** | **100%** | **85%** | **97%** | **102.3** |

## Uso de motores en el híbrido (`test`)

- `clean`, `glare` y `dim_blur`: 20/20 los resolvió el hash (60 de 100 frames).
- `tilt`: 15 por OCR y 5 por MobileNet.
- `hard`: 4 por OCR y 16 por MobileNet.

## Lectura

- **Hash DCT** es imbatible cuando la carta está bien encuadrada: 100% en
  `clean`, `glare` y `dim_blur`, y ~0,2 ms. Su debilidad aquí es geométrica: al
  no haber detector/enderezado de contorno, la escala/rotación de `tilt` y
  `hard` rompe la alineación con el hash canónico del catálogo.
- **OCR** es buen complemento barato: ~65 ms y 80% en `tilt`, pero se hunde con
  desenfoque/poca luz porque el título deja de ser legible.
- **MobileNetV2** es el motor individual más robusto en general (91%), sobre todo
  con inclinación/glare, pero cuesta ~293 ms por frame en CPU y confunde varias
  cartas oscuras en `dim_blur`/`hard`.
- **Híbrido** obtiene la mejor precisión (95% en test) y además es ~3,5× más
  rápido de media que MobileNet solo (83 ms vs 293 ms), porque el hash resuelve
  la mayoría de frames buenos en menos de 1 ms y solo cae a OCR/MobileNet cuando
  hace falta.

## Tamaño

- Índice hash de 40 cartas: 40 × 8 × 4 bytes ≈ **1,3 KB** (el índice completo de
  Moxfield v3 es ~4,6 MB para ~35 000 nombres / ~107 000 hashes).
- Índice de embeddings de 40 cartas (1280 dimensiones, JSON): **~338 KB**; en
  producción habría que añadir cuantización/PQ y un índice ANN.
- El modelo MobileNetV2 + TensorFlow.js se descarga aparte al usar ese motor.

## Siguientes pasos recomendados

1. Añadir detección/enderezado del contorno antes del hash (mejoraría mucho
   `tilt`/`hard` y acercaría el hash a su rendimiento de producción).
2. Probar un OCR más robusto (varios recortes/PSM o un modelo entrenado) y
   combinar su confianza con la del embedding en vez de una cascada fija.
3. Para impresión exacta, leer también número de colección/símbolo de set y
   añadir al catálogo cartas con el mismo nombre y arte repetido.
4. Repetir la evaluación con fotos reales de cámara y un catálogo mucho mayor
   antes de decidir entre hash + OCR o un embedding fine-tuned.
