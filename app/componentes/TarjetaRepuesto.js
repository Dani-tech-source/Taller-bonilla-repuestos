import { formatearPrecio, textoModelos } from "../../lib/formato";
import { enlaceWhatsApp } from "../../lib/contacto";
import IconoCamara from "./IconoCamara";

// Una tarjeta del catálogo. No guarda estado: solo muestra el repuesto
// y avisa con "alVerModelos" cuando el cliente quiere ver los modelos.
// "acciones" son botones extra al final de la tarjeta (en modo administrador: Borrar).
export default function TarjetaRepuesto({ repuesto, alVerModelos, acciones }) {
  const agotado = repuesto.stock === 0;
  const foto = repuesto.fotos?.[0];
  const cantidadModelos = repuesto.modelos?.length ?? 0;
  const whatsapp = enlaceWhatsApp(repuesto);

  return (
    <article className="flex flex-col">
      <div className="aspect-square bg-niebla overflow-hidden mb-4 flex items-center justify-center text-[#a3a8af]">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt={repuesto.nombre} loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <IconoCamara />
        )}
      </div>

      {repuesto.categoria && <p className="text-xs sm:text-sm text-suave">{repuesto.categoria}</p>}
      <h3 className="font-serif font-semibold text-xl sm:text-2xl leading-tight mt-0.5">
        {repuesto.nombre}
      </h3>
      <p className="text-xs sm:text-sm text-suave tracking-wide mt-1">{repuesto.codigo}</p>

      <p className="font-serif text-xl sm:text-[1.65rem] mt-3">{formatearPrecio(repuesto.precio)}</p>
      <p className={`text-xs sm:text-sm ${agotado ? "text-agotado" : "text-disponible"}`}>
        {agotado ? "Agotado" : `Disponible · ${repuesto.stock}`}
      </p>

      {/* mt-auto: la línea de abajo queda alineada en todas las tarjetas de la fila */}
      <div className="mt-auto pt-3">
        <div className="border-t border-plata pt-3 flex flex-col items-start gap-2 text-sm sm:text-[0.95rem]">
          {cantidadModelos > 0 && (
            <button
              type="button"
              onClick={() => alVerModelos(repuesto)}
              className="text-left font-medium underline underline-offset-4 decoration-1 cursor-pointer"
            >
              Ver {textoModelos(cantidadModelos)} {cantidadModelos === 1 ? "compatible" : "compatibles"}
            </button>
          )}
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="text-suave underline underline-offset-4 decoration-1 hover:text-negro"
            >
              Consultar por WhatsApp
            </a>
          )}
        </div>

        {acciones && <div className="mt-3 pt-3 border-t border-niebla">{acciones}</div>}
      </div>
    </article>
  );
}
