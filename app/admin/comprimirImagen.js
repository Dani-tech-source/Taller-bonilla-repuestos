// Comprime una foto EN EL NAVEGADOR antes de subirla (celular o computadora).
// Usa funciones que solo existen en el navegador (createImageBitmap y canvas):
// por eso no tiene tests unitarios: la parte de las medidas sí está probada en
// calcularTamano (lib/fotos.js). Esta se prueba a mano.

import { calcularTamano, TIPO_FOTO } from "../../lib/fotos";

// Calidad JPEG: 0.8 se ve igual en pantalla y pesa mucho menos
const CALIDAD = 0.8;

export async function comprimirImagen(archivo) {
  // "from-image" respeta la orientación de la cámara (fotos que salen de lado)
  const imagen = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const { ancho, alto } = calcularTamano(imagen.width, imagen.height);

  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  lienzo.getContext("2d").drawImage(imagen, 0, 0, ancho, alto);
  imagen.close();

  return new Promise((resolver, rechazar) => {
    lienzo.toBlob(
      (resultado) =>
        resultado ? resolver(resultado) : rechazar(new Error("No se pudo comprimir la foto.")),
      TIPO_FOTO,
      CALIDAD
    );
  });
}
