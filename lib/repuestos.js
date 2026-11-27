// Reglas del negocio para los repuestos del taller

export const CATEGORIAS = [
  "Frenos",
  "Motor",
  "Enfriamiento",
  "Eléctrico",
  "Suspensión",
  "Filtros",
  "Transmisión",
  "Carrocería",
  "Climatización",
];

// Convierte el texto del formulario (un modelo por línea) en una lista limpia:
// quita espacios de más, líneas vacías y modelos repetidos
export function limpiarModelos(texto) {
  const modelos = (texto ?? "")
    .split("\n")
    .map((linea) => linea.trim().replace(/\s+/g, " "))
    .filter((linea) => linea !== "");

  return [...new Set(modelos)];
}

// Revisa los datos del formulario antes de guardarlos.
// Devuelve la lista de errores y los datos ya limpios para la base de datos.
export function validarRepuesto({ nombre, codigo, precio, stock, categoria }) {
  const errores = [];

  const nombreLimpio = (nombre ?? "").trim();
  const codigoLimpio = (codigo ?? "").trim();
  const precioTexto = String(precio ?? "").trim();
  const stockTexto = String(stock ?? "").trim();

  if (nombreLimpio === "") {
    errores.push("El nombre es obligatorio.");
  }

  if (codigoLimpio === "") {
    errores.push("El código es obligatorio.");
  }

  // El precio es opcional: vacío = "Consultar precio"
  let precioNumero = null;
  if (precioTexto !== "") {
    precioNumero = Number(precioTexto);
    if (Number.isNaN(precioNumero) || precioNumero < 0) {
      errores.push("El precio debe ser un número mayor o igual a 0.");
    }
  }

  const stockNumero = Number(stockTexto);
  if (stockTexto === "" || !Number.isInteger(stockNumero) || stockNumero < 0) {
    errores.push("El stock debe ser un número entero mayor o igual a 0.");
  }

  if (!CATEGORIAS.includes(categoria)) {
    errores.push("Escogé una categoría de la lista.");
  }

  return {
    errores,
    datos: {
      nombre: nombreLimpio,
      codigo: codigoLimpio,
      precio: precioNumero,
      stock: stockNumero,
      categoria,
    },
  };
}