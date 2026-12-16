import { Crimson_Text, Inter } from "next/font/google";
import "./globals.css";
import { URL_SITIO, NOMBRE_SITIO, DESCRIPCION_SITIO } from "../lib/sitio";
import RegistrarServiceWorker from "./componentes/RegistrarServiceWorker";

// Títulos: letra con remates, elegante (diseño B)
const crimson = Crimson_Text({
  variable: "--font-crimson",
  subsets: ["latin"],
  weight: ["400", "600"],
});

// Texto: letra limpia y muy legible en celular
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata = {
  metadataBase: new URL(URL_SITIO),
  title: NOMBRE_SITIO,
  description: DESCRIPCION_SITIO,
  // Vista previa al compartir el enlace (WhatsApp, Facebook)
  openGraph: {
    title: NOMBRE_SITIO,
    description: DESCRIPCION_SITIO,
    url: "/",
    siteName: NOMBRE_SITIO,
    locale: "es_HN",
    type: "website",
  },
  // Al agregarla a la pantalla de inicio de un iPhone
  appleWebApp: {
    capable: true,
    title: "Taller Bonilla",
    statusBarStyle: "black",
  },
  other: {
    verificacion: "LEARN-CAP-33F01A9A",
  },
};

// Color de la barra del navegador en el celular (y de la app instalada)
export const viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${crimson.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}
