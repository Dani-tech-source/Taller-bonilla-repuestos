// Reglas del negocio para los repuestos del taller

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
export function validarRepuesto({ nombre, codigo, precio, stock, categoriaId }) {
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

  // Las categorías vienen de la base de datos: aquí solo se revisa que se haya escogido una
  const categoriaNumero = Number(categoriaId);
  if (!Number.isInteger(categoriaNumero) || categoriaNumero <= 0) {
    errores.push("Escogé una categoría de la lista.");
  }

  return {
    errores,
    datos: {
      nombre: nombreLimpio,
      codigo: codigoLimpio,
      precio: precioNumero,
      stock: stockNumero,
      categoria_id: categoriaNumero,
    },
  };
}
// Convierte un repuesto del catálogo en los campos del formulario, para editarlo.
// El formulario trabaja con texto y con el id de la categoría; el catálogo trae el nombre.
export function camposDeRepuesto(repuesto, categorias) {
  const categoria = categorias.find((c) => c.nombre === repuesto.categoria);
  return {
    nombre: repuesto.nombre,
    codigo: repuesto.codigo,
    precio: repuesto.precio == null ? "" : String(repuesto.precio),
    stock: String(repuesto.stock),
    categoriaId: categoria ? String(categoria.id) : "",
    modelos: repuesto.modelos.join("\n"),
  };
}
