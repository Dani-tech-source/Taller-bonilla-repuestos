"use client";

import { enlaceWhatsApp } from "../../lib/contacto";
import Ventana from "./Ventana";

// Ventana con los modelos compatibles de un repuesto y el botón de WhatsApp.
export default function VentanaModelos({ repuesto, alCerrar }) {
  const whatsapp = repuesto ? enlaceWhatsApp(repuesto) : null;
  const cantidad = repuesto?.modelos.length ?? 0;

  return (
    <Ventana
      abierta={Boolean(repuesto)}
      alCerrar={alCerrar}
      titulo={repuesto?.nombre}
      subtitulo={repuesto?.codigo}
      pie={
        whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center bg-negro text-white py-3 font-medium"
          >
            Consultar por WhatsApp
          </a>
        )
      }
    >
      <p className="text-sm text-suave mb-2">
        {cantidad === 1 ? "1 modelo compatible" : `${cantidad} modelos compatibles`}
      </p>
      <ul>
        {repuesto?.modelos.map((modelo) => (
          <li key={modelo} className="py-2.5 border-b border-niebla">
            {modelo}
          </li>
        ))}
      </ul>
    </Ventana>
  );
}
