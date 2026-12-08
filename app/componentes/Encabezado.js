import Link from "next/link";

// Franja negra de arriba: nombre del taller y especialidad.
// El nombre es el título principal (h1) de la página, útil para Google y lectores de pantalla.
export default function Encabezado() {
  return (
    <header className="bg-negro text-white">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-5 flex justify-between items-baseline">
        <h1 className="font-serif text-2xl font-semibold tracking-wide">
          <Link href="/">Taller Bonilla</Link>
        </h1>
        <span className="hidden sm:inline text-sm text-plata">Mercedes-Benz · San Pedro Sula</span>
      </div>

      <div className="filo-plateado" />
    </header>
  );
}