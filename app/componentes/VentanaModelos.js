"use client";

import { useEffect, useRef } from "react";
import { enlaceWhatsApp } from "../../lib/contacto";

// Ventana emergente con los modelos compatibles de un repuesto.
// Usa <dialog>: se cierra con Escape, con la × o tocando afuera, sin mover las tarjetas.
export default function VentanaModelos({ repuesto, alCerrar }) {
  const ventana = useRef(null);

  // Abrir o cerrar la ventana cuando cambia el repuesto escogido
  useEffect(() => {
    const dialogo = ventana.current;
    if (repuesto && !dialogo.open) dialogo.showModal();
    if (!repuesto && dialogo.open) dialogo.close();
  }, [repuesto]);

  function alTocar(evento) {
    // Tocar el fondo oscuro (fuera de la ventana) la cierra
    if (evento.target === ventana.current) ventana.current.close();
  }

  const whatsapp = repuesto ? enlaceWhatsApp(repuesto) : null;
  const cantidad = repuesto?.modelos.length ?? 0;

  return (
    <dialog
      ref={ventana}
      onClose={alCerrar}
      onClick={alTocar}
      aria-labelledby="titulo-modelos"
      className="m-auto w-[min(460px,92vw)] max-h-[82vh] p-0 bg-white text-tinta backdrop:bg-black/70"
    >
      {repuesto && (
        <div className="flex flex-col max-h-[82vh]">
          <div className="px-6 pt-6 pb-4 border-b border-plata flex justify-between gap-4">
            <div>
              <h2 id="titulo-modelos" className="font-serif font-semibold text-2xl leading-tight">
                {repuesto.nombre}
              </h2>
              <p className="text-sm text-suave tracking-wide mt-1">{repuesto.codigo}</p>
            </div>
            <button
              type="button"
              onClick={() => ventana.current.close()}
              aria-label="Cerrar"
              className="text-3xl leading-none self-start cursor-pointer"
            >
              ×
            </button>
          </div>

          <div className="px-6 py-4 overflow-y-auto">
            <p className="text-sm text-suave mb-2">
              {cantidad === 1 ? "1 modelo compatible" : `${cantidad} modelos compatibles`}
            </p>
            <ul>
              {repuesto.modelos.map((modelo) => (
                <li key={modelo} className="py-2.5 border-b border-niebla">
                  {modelo}
                </li>
              ))}
            </ul>
          </div>

          {whatsapp && (
            <div className="px-6 pb-6 pt-2">
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center bg-negro text-white py-3 font-medium"
              >
                Consultar por WhatsApp
              </a>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
