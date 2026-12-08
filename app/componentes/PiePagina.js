import Link from "next/link";
import { WHATSAPP_TALLER } from "../../lib/contacto";

// "50499998888" → "+504 9999-8888"
function numeroLegible(numero) {
  return `+${numero.slice(0, 3)} ${numero.slice(3, 7)}-${numero.slice(7)}`;
}

// Franja negra de abajo con los datos del taller
export default function PiePagina() {
  return (
    <footer className="bg-negro text-plata text-sm">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-9 flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <p className="font-serif text-lg text-white">Taller Bonilla</p>
          <p>Mecánica especializada en Mercedes-Benz · San Pedro Sula, Honduras</p>
        </div>
        <div className="flex flex-col sm:items-end gap-1">
          {WHATSAPP_TALLER && (
            <a
              href={`https://wa.me/${WHATSAPP_TALLER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline underline-offset-4"
            >
              WhatsApp {numeroLegible(WHATSAPP_TALLER)}
            </a>
          )}
          <Link href="/login" className="hover:text-white">
            Acceso del taller
          </Link>
        </div>
      </div>
    </footer>
  );
}
