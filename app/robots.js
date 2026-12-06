import { URL_SITIO } from "../lib/sitio";

// robots.txt: el catálogo se puede indexar; el panel, el login y la API no.
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/login", "/api/"],
    },
    host: URL_SITIO,
  };
}