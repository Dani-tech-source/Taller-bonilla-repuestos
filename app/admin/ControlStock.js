"use client";

import { useEffect, useRef, useState } from "react";

const ESPERA_MS = 600; // se guarda este tiempo después del último toque

// Control "Stock [−] 2 [+]" de cada tarjeta en modo administrador.
// - El número cambia en pantalla al instante (alCambiar), para que se sienta rápido.
// - Se guarda UNA sola vez, poco después del último toque (guardar), en vez de en cada toque.
// - Si no se pudo guardar, el número regresa al último valor guardado.
export default function ControlStock({ repuesto, alCambiar, guardar }) {
  const [estado, setEstado] = useState(""); // "", "guardando", "guardado", "error"
  const espera = useRef(null); // el temporizador del guardado pendiente
  const ultimoGuardado = useRef(repuesto.stock);
  const pendiente = useRef(null); // el número que falta guardar

  // Si el stock cambió desde fuera (por ejemplo con "Editar"), tomarlo como el guardado
  useEffect(() => {
    if (pendiente.current === null) ultimoGuardado.current = repuesto.stock;
  }, [repuesto.stock]);

  // Si la tarjeta desaparece con un cambio pendiente (por un filtro), guardarlo de una vez
  useEffect(() => {
    return () => {
      if (espera.current) {
        clearTimeout(espera.current);
        guardar(repuesto.id, pendiente.current).catch(() => {});
      }
    };
  }, [guardar, repuesto.id]);

  async function guardarAhora() {
    espera.current = null;
    const numero = pendiente.current;
    setEstado("guardando");
    try {
      await guardar(repuesto.id, numero);
      ultimoGuardado.current = numero;
      setEstado("guardado");
    } catch {
      alCambiar(repuesto.id, ultimoGuardado.current);
      setEstado("error");
    } finally {
      pendiente.current = null;
    }
  }

  function cambiar(diferencia) {
    const nuevo = Math.max(0, repuesto.stock + diferencia);
    pendiente.current = nuevo;
    alCambiar(repuesto.id, nuevo);
    setEstado("");
    clearTimeout(espera.current);
    espera.current = setTimeout(guardarAhora, ESPERA_MS);
  }

  const estiloBoton =
    "w-9 h-9 border border-plata bg-white text-lg leading-none text-negro cursor-pointer disabled:opacity-30 disabled:cursor-default";

  const mensajes = {
    guardando: <span className="text-suave">Guardando…</span>,
    guardado: <span className="text-disponible">Guardado ✓</span>,
    error: <span className="text-agotado">No se pudo guardar</span>,
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="text-suave">Stock</span>
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => cambiar(-1)}
          disabled={repuesto.stock === 0}
          aria-label={`Bajar stock de ${repuesto.nombre}`}
          className={estiloBoton}
        >
          −
        </button>
        <span className="w-10 text-center font-medium tabular-nums">{repuesto.stock}</span>
        <button
          type="button"
          onClick={() => cambiar(1)}
          aria-label={`Subir stock de ${repuesto.nombre}`}
          className={estiloBoton}
        >
          +
        </button>
      </div>
      <span aria-live="polite" className="text-xs">
        {mensajes[estado]}
      </span>
    </div>
  );
}
