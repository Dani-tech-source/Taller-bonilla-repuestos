import Link from "next/link";

// Barra gris que solo aparece en modo administrador, debajo del encabezado.
export default function BarraAdmin({ correo, alAgregar, alSalir }) {
  return (
    <div className="bg-grafito text-white">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p>
          <span className="text-plata">Modo administrador · </span>
          {correo}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={alAgregar}
            className="bg-white text-negro px-4 py-2 font-medium cursor-pointer"
          >
            + Agregar repuesto
          </button>
          <Link href="/" target="_blank" className="underline underline-offset-4">
            Ver como cliente
          </Link>
          <button type="button" onClick={alSalir} className="underline underline-offset-4 cursor-pointer">
            <span className="sm:hidden">Salir</span>
            <span className="hidden sm:inline">Cerrar sesión</span>
          </button>
        </div>
      </div>
    </div>
  );
}
