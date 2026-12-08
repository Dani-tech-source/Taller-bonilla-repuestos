import { repositorio } from "../lib/repositorio";
import Encabezado from "./componentes/Encabezado";
import Catalogo from "./componentes/Catalogo";
import PiePagina from "./componentes/PiePagina";

// Siempre traer datos frescos de la base de datos
export const dynamic = "force-dynamic";

// Portada: trae los repuestos en el servidor y arma la página con sus piezas.
// El filtrado ocurre en el navegador (componente Catalogo), al instante.
export default async function Home() {
  let repuestos = null;
  let error = null;
  try {
    repuestos = await repositorio.listarCatalogo();
  } catch (e) {
    error = e;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Encabezado />

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 py-10">
        {error ? (
          <p className="text-agotado">No se pudo cargar el catálogo: {error.message}</p>
        ) : (
          <Catalogo repuestos={repuestos} />
        )}
      </main>

      <PiePagina />
    </div>
  );
}
