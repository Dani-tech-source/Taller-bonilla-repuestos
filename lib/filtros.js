// Filtro del catálogo (funciones puras: se usan en el navegador y se prueban sin él)

// Deja el texto listo para comparar: minúsculas, sin tildes y sin espacios,
// guiones, barras ni otros símbolos. Así "007 420-58 20" y "0074205820" son iguales,
// y "Eléctrico" se encuentra escribiendo "electrico".
export function normalizarTexto(texto) {
  return (texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// ¿El repuesto coincide con lo que escribió el cliente?
// Busca en el nombre, el código y los modelos compatibles.
// Si escribe varias palabras ("bomba c230"), TODAS tienen que aparecer.
export function coincideBusqueda(repuesto, texto) {
  const palabras = (texto ?? "").split(/\s+/).map(normalizarTexto).filter(Boolean);
  if (palabras.length === 0) return true;

  const dondeBuscar = [repuesto.nombre, repuesto.codigo, ...(repuesto.modelos ?? [])].map(
    normalizarTexto
  );

  return palabras.every((palabra) => dondeBuscar.some((campo) => campo.includes(palabra)));
}

// Aplica la búsqueda, la categoría, el modelo y "solo disponibles". Devuelve una lista nueva.
// La categoría y el modelo son EXACTOS (se escogen de una lista); la búsqueda es flexible.
export function filtrarRepuestos(
  repuestos,
  { texto = "", categoria = null, modelo = null, soloDisponibles = false } = {}
) {
  return repuestos.filter(
    (repuesto) =>
      coincideBusqueda(repuesto, texto) &&
      (!categoria || repuesto.categoria === categoria) &&
      (!modelo || (repuesto.modelos ?? []).includes(modelo)) &&
      (!soloDisponibles || repuesto.stock > 0)
  );
}

// Categorías que tienen al menos un repuesto, sin repetir y en orden alfabético
// (para los botones de categoría: no tiene sentido un botón que muestre 0 repuestos).
export function categoriasDelCatalogo(repuestos) {
  const categorias = repuestos.map((repuesto) => repuesto.categoria).filter(Boolean);
  return [...new Set(categorias)].sort((a, b) => a.localeCompare(b, "es"));
}

// Modelos compatibles de todo el catálogo, sin repetir y en orden alfabético
// (para la lista "Modelo de tu carro": solo modelos que tienen al menos un repuesto).
export function modelosDelCatalogo(repuestos) {
  const modelos = repuestos.flatMap((repuesto) => repuesto.modelos ?? []);
  return [...new Set(modelos)].sort((a, b) => a.localeCompare(b, "es"));
}
