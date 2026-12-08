// Contacto con el taller por WhatsApp

// Número del taller en formato internacional, solo dígitos (504 = Honduras).
// Ejemplo: "50499998888". Mientras esté vacío, la página no muestra el enlace.
export const WHATSAPP_TALLER = "50499890104";

// Arma el enlace de WhatsApp con un mensaje ya escrito sobre el repuesto.
// Devuelve null si el taller todavía no tiene número configurado.
export function enlaceWhatsApp(repuesto, numero = WHATSAPP_TALLER) {
  if (!numero) return null;

  const mensaje =
    `Hola, vi en la página el repuesto "${repuesto.nombre}" (código ${repuesto.codigo}). ` +
    "¿Le sirve a mi carro? Modelo y año: ";

  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}
