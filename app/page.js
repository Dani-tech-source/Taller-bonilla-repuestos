import { repositorio } from "../lib/repositorio";

import { formatearPrecio, textoModelos } from "../lib/formato";
import { enlaceWhatsApp } from "../lib/contacto";


// Siempre traer datos frescos de la base de datos
export const dynamic = "force-dynamic";


export default async function Home() {
    let repuestos = null;
  let error = null;
  try {
    repuestos = await repositorio.listarCatalogo();
  } catch (e) {
    error = e;
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Encabezado */}
      <header className="bg-gray-900 text-white px-6 py-8 text-center">
        <h1 className="text-3xl font-bold">Repuestos Taller Bonilla</h1>
        <p className="text-gray-300 mt-1">
          Repuestos para Mercedes-Benz · San Pedro Sula
        </p>
      </header>

      <section className="max-w-6xl mx-auto px-4 py-8">
        {error && (
          <p className="text-red-600">
            No se pudo cargar el catálogo: {error.message}
          </p>
        )}

        {repuestos && (
          <>
            <p className="text-gray-600 mb-6">
              {repuestos.length} repuestos en el catálogo
            </p>

            {/* Tarjetas */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {repuestos.map((r) => {
                const agotado = r.stock === 0;
                const modelos = r.modelos;
                const whatsapp = enlaceWhatsApp(r);

                return (
                  <article
                    key={r.id}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex flex-col"
                  >
                    {/* Foto principal (la primera). Sin foto: espacio con ícono de cámara */}
                    {r.fotos.length > 0 ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.fotos[0]}
                        alt={r.nombre}
                        loading="lazy"
                        className="w-full aspect-[4/3] object-cover rounded mb-3 bg-gray-100"
                      />
                    ) : (
                      <div className="w-full aspect-[4/3] rounded mb-3 bg-gray-100 flex items-center justify-center text-gray-400">
                        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
                          <circle cx="12" cy="13" r="3.5" />
                        </svg>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold text-gray-900">
                        {r.nombre}
                      </h2>
                      {agotado ? (
                        <span className="shrink-0 text-xs font-medium bg-red-100 text-red-700 px-2 py-1 rounded">
                          Agotado
                        </span>
                      ) : (
                        <span className="shrink-0 text-xs font-medium bg-green-100 text-green-700 px-2 py-1 rounded">
                          {r.stock} en stock
                        </span>
                      )}
                    </div>

                    {r.categoria && (
                      <span className="self-start mt-2 text-xs font-medium bg-blue-50 text-blue-700 px-2 py-1 rounded">
                        {r.categoria}
                      </span>
                    )}

                    <p className="text-sm text-gray-500 mt-1">
                      Código: {r.codigo}
                    </p>

                    <p className="text-lg font-bold text-gray-900 mt-3">
                      {formatearPrecio(r.precio)}
                    </p>

                    {/* Al hacer clic se despliega la lista de modelos */}
                    {modelos.length > 0 ? (
                      <details className="mt-3 text-sm">
                        <summary className="cursor-pointer text-blue-700">
                          Compatible con {textoModelos(modelos.length)}
                        </summary>
                        <ul className="mt-2 list-disc list-inside text-gray-700">
                          {modelos.map((modelo) => (
                            <li key={modelo}>{modelo}</li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <p className="mt-3 text-sm text-gray-400">
                        Modelos compatibles: consultar
                      </p>
                    )}

                    {/* La lista de modelos puede estar incompleta: invitar a consultar */}
                    <p className="mt-2 text-xs text-gray-500">
                      ¿No ves tu modelo?{" "}
                      {whatsapp ? (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-700 font-medium underline"
                        >
                          Escribinos por WhatsApp
                        </a>
                      ) : (
                        "Consultá con el taller con el modelo y año de tu carro."
                      )}
                    </p>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </main>
  );
}