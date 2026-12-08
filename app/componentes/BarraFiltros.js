// Barra de búsqueda y filtros. No guarda estado: recibe los filtros actuales
// y avisa los cambios con "alCambiar". La lógica de filtrar está en lib/filtros.js.
export default function BarraFiltros({ filtros, alCambiar, alLimpiar, categorias, modelos, mostrados, total }) {
  const hayFiltros =
    filtros.texto || filtros.categoria || filtros.modelo || filtros.soloDisponibles;

  const estiloPestana = (activa) =>
    `whitespace-nowrap py-1.5 border-b-2 cursor-pointer ${
      activa ? "text-negro border-negro" : "text-suave border-transparent"
    }`;

  return (
    <section aria-label="Buscar y filtrar repuestos" className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
        <label className="flex-1 border-b border-plata">
          <span className="sr-only">Buscar</span>
          <input
            type="search"
            value={filtros.texto}
            onChange={(evento) => alCambiar({ texto: evento.target.value })}
            placeholder="Buscar pieza, código o modelo"
            className="w-full bg-transparent py-2 text-[1.05rem] outline-none placeholder:text-suave"
          />
        </label>

        <label className="sm:w-64 border-b border-plata">
          <span className="sr-only">Modelo de tu carro</span>
          <input
            list="modelos-del-catalogo"
            value={filtros.modelo}
            onChange={(evento) => alCambiar({ modelo: evento.target.value })}
            placeholder="Modelo de tu carro (ej. C230)"
            className="w-full bg-transparent py-2 outline-none placeholder:text-suave"
          />
          <datalist id="modelos-del-catalogo">
            {modelos.map((modelo) => (
              <option key={modelo} value={modelo} />
            ))}
          </datalist>
        </label>
      </div>

      <div className="flex gap-6 overflow-x-auto text-[0.95rem]" role="tablist" aria-label="Categorías">
        <button
          type="button"
          role="tab"
          aria-selected={!filtros.categoria}
          onClick={() => alCambiar({ categoria: null })}
          className={estiloPestana(!filtros.categoria)}
        >
          Todas
        </button>
        {categorias.map((categoria) => (
          <button
            key={categoria}
            type="button"
            role="tab"
            aria-selected={filtros.categoria === categoria}
            onClick={() => alCambiar({ categoria })}
            className={estiloPestana(filtros.categoria === categoria)}
          >
            {categoria}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-suave">
        <p aria-live="polite">
          {mostrados === total ? `${total} repuestos` : `Mostrando ${mostrados} de ${total} repuestos`}
        </p>
        <div className="flex items-center gap-5">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filtros.soloDisponibles}
              onChange={(evento) => alCambiar({ soloDisponibles: evento.target.checked })}
              className="accent-negro"
            />
            Solo disponibles
          </label>
          {hayFiltros && (
            <button type="button" onClick={alLimpiar} className="text-negro underline underline-offset-4 cursor-pointer">
              Limpiar filtros
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
