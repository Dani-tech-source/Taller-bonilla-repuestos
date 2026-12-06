import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { URL_SITIO, NOMBRE_SITIO, DESCRIPCION_SITIO } from "../lib/sitio";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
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
  other: {
    verificacion: "LEARN-CAP-33F01A9A",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}