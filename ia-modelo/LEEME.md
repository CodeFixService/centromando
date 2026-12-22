# 🧠 ia-modelo · IA avanzada propia (G222)
La usa `nucleo/ia.js` en las 6 apps. Vive SOLO aquí (las otras 5 la bajan de este sitio; si falla, de GitHub o jsDelivr).
- `v1/indice.json` lista los trozos (2 MB, gzip) con su huella sha256. La huella del índice está en `IA_HUELLA` (nucleo/ia.js).
- Nunca cambiar los archivos de una versión publicada: hacer `v2/` y cambiar `IA_V` e `IA_HUELLA`.
- Contenido: `Xenova/paraphrase-multilingual-MiniLM-L12-v2` q8 (Apache-2.0) con el vocabulario recortado a español (250.037 → 22.325 piezas; solo texto en minúscula y sin tildes, como lo deja `norm`) y `onnxruntime-web` 1.23.2 (MIT).

## Volver a armarla
En una carpeta de trabajo T: `T/mod/` con `model_quantized.onnx` y `tokenizer.json` de Hugging Face, `T/mod/ort/` con el paquete npm `onnxruntime-web@1.23.2` y `T/pal/` con el paquete npm `an-array-of-spanish-words`.
⚠️ El vocabulario incluye las palabras del código de las 6 apps: rehacerla hoy da otras huellas (por eso siempre versión nueva).
`pip install onnx onnxruntime tokenizers==0.22.2 wordfreq numpy` → `python3 -I ia-modelo/armar.py T v2`
