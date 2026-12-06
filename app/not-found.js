import Link from "next/link";

// Página 404: se muestra cuando la dirección no existe
export default function NoEncontrada() {
  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
      <p className="text-6xl font-bold text-gray-300">404</p>
      <h1 className="mt-4 text-2xl font-bold text-gray-900">No encontramos esa página</h1>
      <p className="mt-2 text-gray-600">
        Puede que el enlace esté mal escrito o que el repuesto ya no esté publicado.
      </p>
      <Link
        href="/"
        className="mt-6 bg-gray-900 text-white rounded px-4 py-2 font-medium"
      >
        Ver el catálogo de repuestos
      </Link>
    </main>
  );
}