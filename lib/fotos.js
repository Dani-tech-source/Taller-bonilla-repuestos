// Reglas de las fotos de los repuestos (funciones puras, sin navegador ni Supabase)

// Máximo de fotos por repuesto
export const MAX_FOTOS = 6;

// Lado más largo, en píxeles, que se guarda (suficiente para verse bien en pantalla)
export const LADO_MAXIMO = 1600;

// Tamaño máximo de la foto original antes de comprimirla
const MAX_BYTES_ORIGINAL = 25 * 1024 * 1024;

const TIPOS_ACEPTADOS = ["image/jpeg", "image/png", "image/webp"];

// Calcula el tamaño reducido manteniendo la proporción. Nunca agranda.
export function calcularTamano(ancho, alto, ladoMaximo = LADO_MAXIMO) {
  if (!(ancho > 0) || !(alto > 0)) {
    throw new Error("Las medidas de la foto deben ser números positivos.");
  }

  const escala = Math.min(1, ladoMaximo / Math.max(ancho, alto));
  return { ancho: Math.round(ancho * escala), alto: Math.round(alto * escala) };
}

// Separa las fotos que se pueden subir de las que no, con el motivo.
// "yaAgregadas" son las fotos que el repuesto ya tiene en el formulario.
export function validarFotos(archivos, yaAgregadas = 0) {
  const aceptadas = [];
  const errores = [];
  let espacio = MAX_FOTOS - yaAgregadas;

  for (const archivo of archivos) {
    if (!TIPOS_ACEPTADOS.includes(archivo.type)) {
      errores.push("Solo se pueden subir fotos (JPG, PNG o WebP).");
    } else if (archivo.size > MAX_BYTES_ORIGINAL) {
      errores.push("Cada foto puede pesar como máximo 25 MB.");
    } else if (espacio <= 0) {
      errores.push(`Cada repuesto puede tener como máximo ${MAX_FOTOS} fotos.`);
    } else {
      aceptadas.push(archivo);
      espacio -= 1;
    }
  }

  // Sin mensajes repetidos
  return { aceptadas, errores: [...new Set(errores)] };
}

// Formato en el que se guardan las fotos comprimidas. JPEG y no WebP porque
// Safari (iPhone) no siempre sabe crear WebP desde el navegador; JPEG funciona en todos.
export const TIPO_FOTO = "image/jpeg";

// Ubicación de la foto dentro del bucket: una carpeta por repuesto y un nombre único
export function rutaFoto(repuestoId, indice, ahora = Date.now()) {
  return `${repuestoId}/${ahora}-${indice}.jpg`;
}

// Devuelve una lista NUEVA con el elemento de la posición "desde" movido a "hacia".
// Si "hacia" se sale de la lista, la devuelve igual (no hay a dónde mover).
export function moverFoto(lista, desde, hacia) {
  const copia = [...lista];
  if (hacia < 0 || hacia >= lista.length || desde < 0 || desde >= lista.length) {
    return copia;
  }

  const [foto] = copia.splice(desde, 1);
  copia.splice(hacia, 0, foto);
  return copia;
}

// Compara las fotos de un repuesto antes y después de editarlas, y dice qué hacer al guardar:
// - subir:     las fotos nuevas, con la posición donde quedaron
// - reordenar: las fotos guardadas que cambiaron de posición
// - borrar:    las fotos guardadas que se quitaron (con su ruta, para borrar el archivo)
// "antes":   [{ id, ruta, orden }]  — las fotos guardadas cuando se abrió la ventana
// "despues": [{ id } | { archivo }] — la lista al tocar Guardar (la primera es la principal)
// No toca Supabase: solo decide. Así se puede probar sin internet.
export function planificarCambiosFotos(antes, despues) {
  const subir = [];
  const reordenar = [];
  const quedan = new Set();

  despues.forEach((foto, posicion) => {
    if (foto.archivo) {
      subir.push({ archivo: foto.archivo, orden: posicion });
      return;
    }
    quedan.add(foto.id);
    const original = antes.find((guardada) => guardada.id === foto.id);
    if (original && original.orden !== posicion) {
      reordenar.push({ id: foto.id, orden: posicion });
    }
  });

  const borrar = antes
    .filter((guardada) => !quedan.has(guardada.id))
    .map(({ id, ruta }) => ({ id, ruta }));

  return { subir, reordenar, borrar };
}
