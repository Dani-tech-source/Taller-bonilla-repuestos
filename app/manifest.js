import { NOMBRE_SITIO, DESCRIPCION_SITIO } from "../lib/sitio";

// Manifest de la PWA: permite "Agregar a pantalla de inicio" y que la página
// se abra como una app (sin la barra del navegador). Next lo sirve en /manifest.webmanifest
export default function manifest() {
  return {
    name: NOMBRE_SITIO,
    short_name: "Taller Bonilla",
    description: DESCRIPCION_SITIO,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#000000",
    lang: "es",
    icons: [
      { src: "/iconos/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/iconos/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/iconos/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
