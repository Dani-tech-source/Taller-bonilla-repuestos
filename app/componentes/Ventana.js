"use client";

import { useEffect, useRef } from "react";

// Ventana emergente reutilizable (la usan "modelos compatibles" y "agregar repuesto").
// Usa <dialog>: el navegador ya resuelve el fondo oscuro, la tecla Escape y el foco.
// - cerrarAfuera: si tocar fuera de la ventana la cierra (no conviene en formularios,
//   porque un toque por accidente borraría lo que ya se escribió).
// - bloqueada: mientras algo se está guardando, no se puede cerrar.
export default function Ventana({
  abierta,
  alCerrar,
  titulo,
  subtitulo,
  pie,
  ancha = false,
  cerrarAfuera = true,
  bloqueada = false,
  children,
}) {
  const ventana = useRef(null);

  // Abrir o cerrar cuando cambia "abierta"
  useEffect(() => {
    const dialogo = ventana.current;
    if (abierta && !dialogo.open) dialogo.showModal();
    if (!abierta && dialogo.open) dialogo.close();
  }, [abierta]);

  function alTocar(evento) {
    // Tocar el fondo oscuro (fuera de la ventana)
    if (cerrarAfuera && !bloqueada && evento.target === ventana.current) ventana.current.close();
  }

  function alEscape(evento) {
    if (bloqueada) evento.preventDefault();
  }

  return (
    <dialog
      ref={ventana}
      onClose={alCerrar}
      onCancel={alEscape}
      onClick={alTocar}
      aria-labelledby="titulo-ventana"
      className={`m-auto ${ancha ? "w-[min(620px,94vw)]" : "w-[min(460px,92vw)]"} max-h-[88vh] p-0 bg-white text-tinta backdrop:bg-black/70`}
    >
      {abierta && (
        <div className="flex flex-col max-h-[88vh]">
          <div className="px-6 pt-6 pb-4 border-b border-plata flex justify-between gap-4">
            <div>
              <h2 id="titulo-ventana" className="font-serif font-semibold text-2xl leading-tight">
                {titulo}
              </h2>
              {subtitulo && <p className="text-sm text-suave tracking-wide mt-1">{subtitulo}</p>}
            </div>
            {!bloqueada && (
              <button
                type="button"
                onClick={() => ventana.current.close()}
                aria-label="Cerrar"
                className="text-3xl leading-none self-start cursor-pointer"
              >
                ×
              </button>
            )}
          </div>

          <div className="px-6 py-4 overflow-y-auto">{children}</div>

          {pie && <div className="px-6 pb-6 pt-2">{pie}</div>}
        </div>
      )}
    </dialog>
  );
}
