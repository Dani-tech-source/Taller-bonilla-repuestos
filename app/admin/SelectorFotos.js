"use client";

import { useRef, useState } from "react";
import { validarFotos, moverFoto, MAX_FOTOS } from "../../lib/fotos";

let contador = 0;

// Selector de fotos para un repuesto.
// - "Subir fotos": galería del celular o archivos de la computadora (varias a la vez).
// - "Tomar foto": en el celular abre la cámara de atrás.
// - En computadora también se pueden arrastrar fotos al recuadro.
// - Con las flechas ◀ ▶ se cambia el orden; la primera es la foto principal.
// Las fotos se guardan en el componente padre (fotos / alCambiar) para que él las suba.
// Cada foto es nueva ({ id, archivo, vista }) o ya guardada ({ id, guardada, vista }).
export default function SelectorFotos({ fotos, alCambiar, deshabilitado = false }) {
  const inputArchivos = useRef(null);
  const inputCamara = useRef(null);
  const [errores, setErrores] = useState([]);
  const [arrastrando, setArrastrando] = useState(false);

  function agregar(lista) {
    const { aceptadas, errores } = validarFotos([...lista], fotos.length);
    setErrores(errores);
    if (aceptadas.length === 0) return;

    const nuevas = aceptadas.map((archivo) => ({
      id: `foto-${Date.now()}-${contador++}`,
      archivo,
      vista: URL.createObjectURL(archivo), // miniatura temporal en el navegador
    }));
    alCambiar([...fotos, ...nuevas]);
  }

  function alEscoger(evento) {
    agregar(evento.target.files);
    evento.target.value = ""; // permite volver a escoger la misma foto
  }

  function quitar(id) {
    const foto = fotos.find((f) => f.id === id);
    // Solo las fotos nuevas tienen una miniatura temporal que liberar;
    // las ya guardadas muestran su dirección de Supabase.
    if (foto?.archivo) URL.revokeObjectURL(foto.vista);
    alCambiar(fotos.filter((f) => f.id !== id));
  }

  function mover(desde, hacia) {
    alCambiar(moverFoto(fotos, desde, hacia));
  }

  function alSoltar(evento) {
    evento.preventDefault();
    setArrastrando(false);
    if (!deshabilitado) agregar(evento.dataTransfer.files);
  }

  const lleno = fotos.length >= MAX_FOTOS;
  const estiloBoton =
    "border border-negro px-3 py-2 text-sm bg-white text-negro cursor-pointer disabled:opacity-40";

  return (
    <div className="flex flex-col gap-1.5 text-sm text-suave">
      <span>
        Fotos ({fotos.length} de {MAX_FOTOS})
      </span>

      <div
        onDragOver={(evento) => {
          evento.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={alSoltar}
        className={`border border-dashed p-3 flex flex-col gap-3 ${
          arrastrando ? "border-negro bg-niebla" : "border-plata"
        }`}
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputArchivos.current.click()}
            disabled={deshabilitado || lleno}
            className={estiloBoton}
          >
            Subir fotos
          </button>
          <button
            type="button"
            onClick={() => inputCamara.current.click()}
            disabled={deshabilitado || lleno}
            className={estiloBoton}
          >
            Tomar foto
          </button>
          <span className="self-center text-xs text-suave hidden sm:inline">
            o arrastrá las fotos aquí
          </span>
        </div>

        {/* Inputs escondidos: los botones de arriba los abren */}
        <input
          ref={inputArchivos}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={alEscoger}
          className="hidden"
        />
        <input
          ref={inputCamara}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={alEscoger}
          className="hidden"
        />

        {fotos.length > 0 && (
          // Las miniaturas no se pueden arrastrar: si se pudiera, al soltarlas dentro
          // del recuadro el navegador las tomaría como fotos nuevas y se duplicarían.
          <ul className="grid grid-cols-3 gap-2" onDragStart={(evento) => evento.preventDefault()}>
            {fotos.map((foto, indice) => (
              <li key={foto.id} className="flex flex-col gap-1">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={foto.vista}
                    alt={`Foto ${indice + 1}`}
                    draggable={false}
                    className="w-full aspect-square object-cover bg-niebla"
                  />
                  {indice === 0 && (
                    <span className="absolute bottom-1 left-1 bg-negro text-white text-xs px-1.5 py-0.5">
                      Principal
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => quitar(foto.id)}
                    disabled={deshabilitado}
                    aria-label={`Quitar foto ${indice + 1}`}
                    className="absolute top-1 right-1 bg-white/90 rounded-full w-6 h-6 leading-6 text-center"
                  >
                    ×
                  </button>
                </div>

                {/* Cambiar el orden: funciona igual con el dedo y con el mouse */}
                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => mover(indice, indice - 1)}
                    disabled={deshabilitado || indice === 0}
                    aria-label={`Mover foto ${indice + 1} a la izquierda`}
                    className="border border-plata px-2 text-xs text-negro disabled:opacity-30"
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    onClick={() => mover(indice, indice + 1)}
                    disabled={deshabilitado || indice === fotos.length - 1}
                    aria-label={`Mover foto ${indice + 1} a la derecha`}
                    className="border border-plata px-2 text-xs text-negro disabled:opacity-30"
                  >
                    ▶
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {errores.length > 0 && (
        <ul className="text-agotado list-disc list-inside">
          {errores.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
