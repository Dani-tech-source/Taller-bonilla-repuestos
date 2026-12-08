"use client";

import { useEffect, useMemo, useState } from "react";
import { filtrarRepuestos, categoriasDelCatalogo, modelosDelCatalogo } from "../../lib/filtros";
import BarraFiltros from "./BarraFiltros";
import TarjetaRepuesto from "./TarjetaRepuesto";
import VentanaModelos from "./VentanaModelos";

const SIN_FILTROS = { texto: "", categoria: null, modelo: "", soloDisponibles: false };

// Lee los filtros de la dirección (?buscar=C230&categoria=Frenos...) para que
// se pueda compartir un enlace ya filtrado, por ejemplo "todo lo que hay para un C230".
function filtrosDeLaDireccion() {
  const parametros = new URLSearchParams(window.location.search);
  return {
    texto: parametros.get("buscar") ?? "",
    categoria: parametros.get("categoria"),
    modelo: parametros.get("modelo") ?? "",
    soloDisponibles: parametros.get("disponibles") === "1",
  };
}

function guardarEnLaDireccion(filtros) {
  const parametros = new URLSearchParams();
  if (filtros.texto) parametros.set("buscar", filtros.texto);
  if (filtros.categoria) parametros.set("categoria", filtros.categoria);
  if (filtros.modelo) parametros.set("modelo", filtros.modelo);
  if (filtros.soloDisponibles) parametros.set("disponibles", "1");
  const consulta = parametros.toString();
  window.history.replaceState(null, "", consulta ? `?${consulta}` : window.location.pathname);
}

// Catálogo interactivo: guarda los filtros y filtra en el navegador, al instante,
// sin volver a consultar la base de datos.
// "accionesDe" (opcional) devuelve los botones extra de cada tarjeta: así el mismo
// catálogo sirve para el cliente y para el modo administrador.
export default function Catalogo({ repuestos, accionesDe }) {
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const [repuestoModelos, setRepuestoModelos] = useState(null);

  // Al abrir la página, tomar los filtros que vengan en el enlace
  useEffect(() => {
    setFiltros(filtrosDeLaDireccion());
  }, []);

  const categorias = useMemo(() => categoriasDelCatalogo(repuestos), [repuestos]);
  const modelos = useMemo(() => modelosDelCatalogo(repuestos), [repuestos]);

  // El modelo solo filtra cuando coincide con uno de la lista (sin importar mayúsculas)
  const modeloEscogido =
    modelos.find((modelo) => modelo.toLowerCase() === filtros.modelo.trim().toLowerCase()) ?? null;

  const resultados = useMemo(
    () => filtrarRepuestos(repuestos, { ...filtros, modelo: modeloEscogido }),
    [repuestos, filtros, modeloEscogido]
  );

  function cambiarFiltros(cambio) {
    const nuevos = { ...filtros, ...cambio };
    setFiltros(nuevos);
    guardarEnLaDireccion(nuevos);
  }

  function limpiarFiltros() {
    setFiltros(SIN_FILTROS);
    guardarEnLaDireccion(SIN_FILTROS);
  }

  if (repuestos.length === 0) {
    return (
      <div className="mt-6 text-center">
        <p className="font-serif text-2xl">Todavía no hay repuestos publicados</p>
      </div>
    );
  }

  return (
    <>
      <BarraFiltros
        filtros={filtros}
        alCambiar={cambiarFiltros}
        alLimpiar={limpiarFiltros}
        categorias={categorias}
        modelos={modelos}
        mostrados={resultados.length}
        total={repuestos.length}
      />

      {resultados.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-4">
          {resultados.map((repuesto) => (
            <TarjetaRepuesto
              key={repuesto.id}
              repuesto={repuesto}
              alVerModelos={setRepuestoModelos}
              acciones={accionesDe?.(repuesto)}
            />
          ))}
        </div>
      ) : (
        <div className="mt-12 text-center">
          <p className="font-serif text-2xl">No encontramos repuestos con esos filtros</p>
          <p className="mt-2 text-suave">Probá con otra palabra, otro modelo o quitá algún filtro.</p>
          <button
            type="button"
            onClick={limpiarFiltros}
            className="mt-5 bg-negro text-white px-5 py-2.5 cursor-pointer"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      <VentanaModelos repuesto={repuestoModelos} alCerrar={() => setRepuestoModelos(null)} />
    </>
  );
}
