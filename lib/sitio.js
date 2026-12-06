// Datos generales del sitio, usados en metadatos, robots.txt y la imagen para compartir.

// URL pública del sitio. En Vercel se toma del dominio de producción;
// en la computadora local se usa localhost.
export const URL_SITIO = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const NOMBRE_SITIO = "Repuestos Taller Bonilla";

export const DESCRIPCION_SITIO =
  "Repuestos para Mercedes-Benz en San Pedro Sula, Honduras: precio, disponibilidad y modelos compatibles.";