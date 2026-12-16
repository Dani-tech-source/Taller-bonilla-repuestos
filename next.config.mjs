/** @type {import('next').NextConfig} */

// Encabezados de seguridad que se envían en todas las respuestas
const headersDeSeguridad = [
  // Obliga a usar HTTPS durante 2 años
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Impide que otra página meta este sitio dentro de un iframe (clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // El navegador no debe "adivinar" el tipo de los archivos
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Al salir hacia otro sitio, solo se envía el dominio, no la ruta completa
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // El sitio no usa micrófono ni ubicación
  { key: "Permissions-Policy", value: "microphone=(), geolocation=()" },
];

const nextConfig = {
  /* config options here */
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: headersDeSeguridad },
      // El service worker no se guarda en cache del navegador: así los cambios llegan de inmediato
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;